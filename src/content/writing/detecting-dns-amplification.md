---
title: "Detecting DNS amplification by pairing queries with responses"
description: "In a DNS amplification attack, the victim receives answers to questions it never asked. A live demo of how pairing each response with its query reveals the target."
date: 2026-12-22
tags: [network-security, dns]
draft: false
---

In a DNS amplification attack, the victim is flooded with DNS responses. Each one can look perfectly normal. What gives the attack away is that nobody on the network asked for them.

The demo below watches simulated traffic between 6 hosts and 6 DNS resolvers. At some point an attack starts against one of the hosts.

[Run the DNS monitor](/writing/detecting-dns-amplification/#demo)

## How the attack works

DNS mostly runs over UDP, which has no handshake. A resolver that receives a query has no way to confirm that the source address is real, so it sends the answer to whatever address the packet claims.

An attacker uses that in two ways:

- **Reflection.** The attacker sends queries with the victim's address as the source, and the resolvers send their answers to the victim.
- **Amplification.** The queries are chosen so that the answers are much larger. The attacker spends a little bandwidth and the victim receives a lot.

CISA's alert on [UDP-based amplification attacks](https://www.cisa.gov/news-events/alerts/2014/01/17/udp-based-amplification-attacks) puts the bandwidth amplification factor for DNS at 28 to 54.

## Pairing

The spoofed queries go from the attacker to the resolvers, so they never cross the victim's network. A monitor on that network sees the responses without the queries. That is the whole detection idea:

```js
function onQuery(id, host, resolver) {
  pending.set(id, { host, resolver });
}

function onResponse(id, host, resolver, bytes) {
  if (pending.delete(id)) return;   // someone asked for this
  unrequested.add(host, resolver, bytes);
}
```

In real traffic the key would be the client address and port, the resolver address, the DNS transaction ID and the question being asked, not a single number.

The demo shows two amounts for each host: data it asked for and data nobody asked for. Below them are the latest packets. A resolver is flagged for a host once it has sent that host three responses it never asked for. When all six resolvers are flagged for the same host, the demo marks that host as under attack.

## Why not flag the first one?

Unpaired responses also happen on healthy networks. A packet can be duplicated, an answer can arrive after the monitor has stopped waiting, and a monitor that has just started will have missed some queries.

The demo duplicates about one response in twenty for this reason. Waiting for three from the same resolver removes most of the false alarms, and the pattern across resolvers removes the rest. One noisy resolver earns a single flag, while an attack collects one from every resolver.

A real monitor also has to forget. Queries that never get an answer must expire after a few seconds, or the table grows until the monitor itself becomes the problem.

## What detection doesn't do

Knowing which host is under attack doesn't give the bandwidth back. By the time responses reach the monitor, they have already used the link. Dropping them has to happen upstream, at the provider or a DDoS protection service.

The monitor also needs to see both directions of traffic. If queries leave by one path and answers return by another, every response looks unrequested.

The causes are fixed elsewhere. Networks can filter outgoing packets with forged source addresses, as [BCP 38](https://www.rfc-editor.org/rfc/rfc2827) recommends. Resolver operators can stop answering queries from the whole internet, and can limit how often they send the same answer.

## Where this came from

I built an earlier version of this as a project, in C with pcap to capture the traffic and MySQL to store the request and response pairs. The demo keeps the idea and leaves out the packet parsing.
