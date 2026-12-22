export const profile = {
  name: 'Jafar Sarif',
  role: 'Senior Security Engineer',
  company: 'Netskope',
  city: 'Bengaluru, India',
  email: 'jafarsarifse@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jafarsarif10/',
  resume: '/jafar-sarif-resume.pdf', // file lives in public/
  github: 'https://github.com/sarifjafar',
  description:
    'Jafar Sarif is a Senior Security Engineer at Netskope in Bengaluru, working on fuzzing, product and AI security, and security automation. Previously at Citrix and Intel.',
};

export const focus = [
  {
    title: 'Fuzzing',
    text: 'Leading the fuzzing initiative at Netskope. Before that, built a coverage-guided framework for Citrix NetScaler that runs in CI/CD, triages its own crashes and produces reproducible PoCs, and wrote firmware fuzzers at Intel.',
    tools: 'AFL++, libFuzzer, custom harnesses',
  },
  {
    title: 'AI security',
    text: 'Pentested Citrix Copilot and other LLM workloads for prompt injection, data poisoning and insecure output handling, then designed the guardrails. Assessed AI pipelines on Intel Gaudi and Jaguar Shores.',
    tools: 'OWASP LLM Top 10, MITRE ATLAS',
  },
  {
    title: 'Product security',
    text: 'Penetration testing, secure code review and STRIDE threat models across web, API, cloud, Windows thick clients and server firmware, with findings carried through to a fix alongside engineering and PSIRT.',
    tools: 'Burp Suite, OWASP ZAP, SAST/DAST',
  },
  {
    title: 'Security automation',
    text: 'LLM agents that triage SAST results, judge exploitability and suggest fixes, and assessment tooling on Kubernetes that cut assessment time by 40% at Intel.',
    tools: 'Python, Flask, RAG, Kubernetes',
  },
];

// The home page stack, top layer first. Each links to jobs on the Experience page, by `id`.
export const layers: { name: string; hint: string; text: string; jobs: string[] }[] = [
  {
    name: 'AI systems', hint: 'Copilot, LLM workloads',
    text: 'Pentested Citrix Copilot and other LLM workloads for prompt injection, data poisoning and insecure output handling. Assessed AI models and data pipelines for Intel Gaudi and Jaguar Shores.',
    jobs: ['citrix', 'intel-research'],
  },
  {
    name: 'Web apps and APIs', hint: 'OWASP Top 10',
    text: 'Pentested web applications and APIs at Intel, mapped findings to the OWASP Top 10 and drove the fixes to closure.',
    jobs: ['intel-firmware'],
  },
  {
    name: 'Desktop clients and cloud', hint: 'Citrix Secure Access',
    text: 'Pentested Citrix Secure Access across its Windows thick client, APIs and cloud services. Found and fixed high-severity vulnerabilities in cloud virtualization components.',
    jobs: ['citrix'],
  },
  {
    name: 'Network services', hint: 'NetScaler',
    text: 'Built a coverage-guided fuzzing framework for the network-facing services of NetScaler, running continuously in CI/CD with automated crash triage.',
    jobs: ['citrix'],
  },
  {
    name: 'Server firmware', hint: 'Intel Xeon, OpenBMC',
    text: 'Pentested Xeon platform firmware, including OpenBMC, secure firmware update and telemetry. Wrote custom firmware fuzzers with AFL++ and libFuzzer.',
    jobs: ['intel-firmware'],
  },
];

export const jobs = [
  {
    id: 'netskope', role: 'Senior Security Engineer', company: 'Netskope', from: 'Sep 2026', to: 'Present',
    short: 'Leading the fuzzing initiative, and building and integrating security tooling.',
    points: [
      'Leading the fuzzing initiative to find vulnerabilities in Netskope products before release.',
      'Integrating, maintaining and automating security tools for the security organization, and developing internal tools and scripts.',
      'Supporting cloud, AI infrastructure and CI/CD hardening, and driving remediation of identified risks with engineering teams.',
    ],
  },
  {
    id: 'citrix', role: 'Senior Product Security Engineer', company: 'Citrix R&D India', from: 'Aug 2025', to: 'Sep 2026',
    short: 'NetScaler fuzzing in CI/CD, LLM pentesting and AI agents for SAST triage.',
    points: [
      'Designed and built a coverage-guided fuzzing framework for the network-facing services of NetScaler (Citrix Gateway), running continuously in CI/CD with automated crash triage and reproducible PoCs.',
      'Built LLM-powered agents for SAST triage, exploitability analysis and remediation guidance across source code, dependencies and CI/CD.',
      'Pentested Citrix Copilot and other LLM workloads for prompt injection, model and data poisoning and insecure output handling, and designed security guardrails for production AI.',
      'Pentested Citrix Secure Access across its Windows thick client, APIs and cloud services.',
      'Found and remediated high-severity vulnerabilities in cloud virtualization components through manual code review and static analysis.',
      'Owned the vulnerability management lifecycle, from validation to remediation within SLAs, with engineering and PSIRT.',
    ],
  },
  {
    id: 'intel-research', role: 'Security Research Engineer', company: 'Intel India', from: 'Oct 2023', to: 'Jul 2025',
    short: 'AI platform assessments, threat models and automation that cut assessment time by 40%.',
    points: [
      'Built Flask-based assessment automation deployed on Kubernetes that cut assessment time by 40%.',
      'Built a RAG-based AI agent for vulnerability triage, code review and threat modeling.',
      'Assessed AI models, interfaces and data pipelines for Gaudi and Jaguar Shores.',
      'Designed STRIDE threat models for Xeon server platforms and Jaguar Shores rack-scale AI security.',
      'Ran developer security training and documented secure development practices to drive SSDL adoption.',
    ],
  },
  {
    id: 'intel-firmware', role: 'Security Researcher', company: 'Intel India', from: 'Jul 2021', to: 'Sep 2023',
    short: 'Pentesting and fuzzing Xeon platform firmware, web applications and APIs.',
    points: [
      'Pentested Xeon platform firmware: OpenBMC, out-of-band manageability, secure firmware update, secure telemetry and RAS.',
      'Wrote custom firmware fuzzers with AFL++ and libFuzzer, with reproducible PoCs for critical bugs.',
      'Pentested web applications and APIs, mapping findings to the OWASP Top 10 and driving fixes to closure.',
      'Ran vulnerability triage for security-critical SoC firmware across SAST/DAST, dependency-scan and code review findings.',
    ],
  },
  {
    id: 'mcafee', role: 'Software Engineer Intern', company: 'McAfee', from: 'Jan 2017', to: 'Jul 2017',
    short: 'Evil Twin Wi-Fi detection and Android app testing.',
    points: [
      'Built a module that detects Evil Twin access points on public Wi-Fi with 78% accuracy, using device fingerprinting.',
      'Tested Android applications with Drozer, JADX and apktool.',
    ],
  },
];

export const education = [
  { school: 'Indian Institute of Information Technology Allahabad (IIITA)', degree: 'M.Tech in Cyber Law and Information Security', when: '2019 – 2021' },
  { school: 'Kaziranga University, Jorhat', degree: 'B.Tech in Computer Science and Engineering', when: '2013 – 2017' },
];

export const skills = [
  ['Testing', 'Penetration testing (web, API, cloud, thick client), secure code review, SAST/DAST, threat modeling (STRIDE), Burp Suite, OWASP ZAP, Postman, Nmap, Wireshark'],
  ['Fuzzing and research', 'AFL++, libFuzzer, custom harnesses, crash triage, PoC development, firmware security'],
  ['AI security', 'LLM pentesting, prompt injection testing, guardrails, OWASP LLM Top 10, MITRE ATLAS, RAG, LLM agents'],
  ['Vulnerability management', 'Triage and validation, CVSS and risk-based prioritization, remediation SLAs, PSIRT coordination, SSDL'],
  ['Languages and platforms', 'Python, C/C++, Java, shell, Flask, Git, Docker, Kubernetes, AWS, Azure'],
];

export const award = 'DPEA Leadership Award (Division Recognition) at Intel, for strengthening the Secure Development Lifecycle.';

// Add `url` to a project once its code or write-up is public and the title becomes a link.
export const projects: { title: string; text: string; tools: string; url?: string }[] = [
  { title: 'Philosopher Stone', text: 'A customizable framework that automates the repetitive parts of a pentest: reconnaissance, vulnerability scanning and exploitation.', tools: 'Python, Metasploit, Nmap, Vulscan' },
  { title: 'DNS amplification detector', text: 'Detects DNS reflection attacks by pairing each response with the query that should have caused it, and analyzing the payloads.', tools: 'C, MySQL, pcap, Wireshark' },
  { title: 'Intrusion detection with SVM', text: 'A network intrusion classifier trained on the KDD Cup dataset and validated on a live network.', tools: 'Python, SVM, Docker' },
];
