/* Static content: How-to-study page and the ports/protocols table. Citations verified 2026-12-09 (DOIs via Crossref). */
(function () {
  'use strict';
  const SP = window.SP;
  const C = (SP.content = {});
  const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  C.ext = ext;

  C.MESSER_INDEX = 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/';
  C.COMPTIA_701 = 'https://www.comptia.org/en/certifications/security/v7/';
  C.COMPTIA_801 = 'https://www.comptia.org/en/certifications/security/v8/';

  C.bookNote = `<strong>Book SY0-701, not SY0-801.</strong> SY0-801 launched on Nov 17, 2026, but this site, Professor Messer's free
    course and nearly all practice material are built for SY0-701. SY0-701 (English) stays bookable until it retires on
    Jun 11, 2027, so it is the right exam for Dec 21. When you book, check that the exam code says <strong>SY0-701</strong>.
    Sources: ${ext(C.COMPTIA_701, 'CompTIA Security+ V7')} · ${ext(C.COMPTIA_801, 'CompTIA Security+ V8')}.`;

  const cite = (authors, year, title, venue, doi) =>
    `<li class="cite">${authors} (${year}). ${title}. <em>${venue}</em>. ${ext('https://doi.org/' + doi, 'doi:' + doi)}</li>`;

  C.studyHtml = `
<p class="lead">The short version: <strong>test yourself before and after you study, space it out, mix topics, and sleep.</strong>
Every step of a day on this site is built around those five findings.</p>

<h2>What the research says</h2>
<div class="cards-grid">
  <section class="card">
    <h3>1. Retrieval practice (testing) beats rereading</h3>
    <p>Students who took practice tests remembered far more a week later than students who reread the same text:
    56% vs 42% after one week in Experiment 1, and 61% vs 40% in Experiment 2, even though the rereading group saw the
    text about four times as often. Rereading only won at the 5-minute test.</p>
    <p class="how"><strong>On this site:</strong> block quizzes, the day exam, the review deck and flashcards are all retrieval.
    Do not reread notes "one more time": take a quiz.</p>
  </section>
  <section class="card">
    <h3>2. Spacing beats cramming</h3>
    <p>A meta-analysis of 839 assessments (317 experiments) found that spreading study over time beats massing it, and that
    the best gap between sessions grows with how long you need to remember.</p>
    <p class="how"><strong>On this site:</strong> missed questions come back after 1, 3 and 7 days (the review deck), and
    flashcards use the same boxes. Do the review deck first every morning.</p>
  </section>
  <section class="card">
    <h3>3. Test first (the pretesting effect)</h3>
    <p>Trying to answer questions <em>before</em> reading the material improved later test scores over spending the same time
    studying, even for questions people got wrong on the pretest (75% vs 56% in Experiment 1).</p>
    <p class="how"><strong>On this site:</strong> each day starts with a 10-question pretest. Getting most of it wrong is normal
    and useful: it tells your brain what to look for in the videos.</p>
  </section>
  <section class="card">
    <h3>4. Which techniques work (Dunlosky et al. review)</h3>
    <p>A review of ten common techniques rated <strong>practice testing</strong> and <strong>distributed practice</strong> as
    high utility; elaborative interrogation, self-explanation and interleaved practice as moderate; and summarizing,
    highlighting, the keyword mnemonic, imagery for text and rereading as low utility.</p>
    <p class="how"><strong>On this site:</strong> after every answer, read the explanation and ask "why is that the right
    control / attack / tool?" (self-explanation). Skip highlighting.</p>
  </section>
  <section class="card">
    <h3>5. Interleaving (mix the topics)</h3>
    <p>Students who practiced mixed problem types scored worse during practice (60% vs 89%) but much better on a test a
    week later (63% vs 20%). Mixing forces you to pick the right method, which is exactly what scenario questions ask.</p>
    <p class="how"><strong>On this site:</strong> the day exam mixes all blocks; the review deck and mock exams mix all days.</p>
  </section>
  <section class="card">
    <h3>6. Sleep consolidates memory</h3>
    <p>Sleep after learning helps stabilize new memories and fold them into long-term memory; learning and recall work best
    when you are awake and rested.</p>
    <p class="how"><strong>On this site:</strong> stop studying at a fixed time each night. A short review before bed, then sleep,
    beats an all-nighter. Sleep well on Dec 20.</p>
  </section>
</div>

<h3>Sources</h3>
<ul class="cites">
${cite('Roediger, H. L., III, & Karpicke, J. D.', 2006, 'Test-enhanced learning: Taking memory tests improves long-term retention', 'Psychological Science, 17(3), 249-255', '10.1111/j.1467-9280.2006.01693.x')}
${cite('Karpicke, J. D., & Blunt, J. R.', 2011, 'Retrieval practice produces more learning than elaborative studying with concept mapping', 'Science, 331(6018), 772-775', '10.1126/science.1199327')}
${cite('Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D.', 2006, 'Distributed practice in verbal recall tasks: A review and quantitative synthesis', 'Psychological Bulletin, 132(3), 354-380', '10.1037/0033-2909.132.3.354')}
${cite('Richland, L. E., Kornell, N., & Kao, L. S.', 2009, 'The pretesting effect: Do unsuccessful retrieval attempts enhance learning?', 'Journal of Experimental Psychology: Applied, 15(3), 243-257', '10.1037/a0016496')}
${cite('Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T.', 2013, "Improving students' learning with effective learning techniques: Promising directions from cognitive and educational psychology", 'Psychological Science in the Public Interest, 14(1), 4-58', '10.1177/1529100612453266')}
${cite('Rohrer, D., & Taylor, K.', 2007, 'The shuffling of mathematics problems improves learning', 'Instructional Science, 35(6), 481-498', '10.1007/s11251-007-9015-8')}
${cite('Diekelmann, S., & Born, J.', 2010, 'The memory function of sleep', 'Nature Reviews Neuroscience, 11(2), 114-126', '10.1038/nrn2762')}
</ul>

<h2>What Security+ passers recommend</h2>
<p>Pass reports on ${ext('https://www.reddit.com/r/CompTIA/', 'r/CompTIA')} repeat the same recipe: watch Professor Messer's
free SY0-701 videos, then do lots of practice exam questions (and review every explanation, right or wrong), and practice
PBQs so the hands-on questions at the start of the exam do not eat your time. Messer's own
${ext('https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/how-to-pass-your-sy0-701-security-exam/', '"How to Pass Your SY0-701 Security+ Exam"')}
video and his ${ext('https://www.professormesser.com/sy0-701-secplus-resources/', 'Security+ study resources page')}
describe the same path: the ${ext(C.MESSER_INDEX, 'free video course')}, the exam objectives as a checklist, and
practice exams before the real one. (Community advice is anecdotal; it agrees with the research above.)</p>

<table class="map">
  <thead><tr><th scope="col">Common advice</th><th scope="col">Where it is on this site</th></tr></thead>
  <tbody>
    <tr><td>Watch Messer's videos objective by objective</td><td>Each block links its Messer videos (open in a new tab)</td></tr>
    <tr><td>Know the exam objectives</td><td>Every question is tagged with its objective; results break down by objective</td></tr>
    <tr><td>Do many practice questions, read every explanation</td><td>Pretest, block quizzes, day exams, review deck; explanation + why each wrong option is wrong</td></tr>
    <tr><td>Practice PBQs</td><td>Activities each day; 3-4 PBQs at the start of every mock exam</td></tr>
    <tr><td>Take full timed practice exams before the real one</td><td>Mock exams Dec 17-20: 90 items, 90 minutes, scaled estimate</td></tr>
    <tr><td>Drill your weak areas</td><td>Weak-objective list after each mock + "Weak-area drill"</td></tr>
    <tr><td>Memorize ports and acronyms</td><td>Print center: ports/protocols table and the acronym list</td></tr>
  </tbody>
</table>

<h2>Your daily routine (Dec 10-16)</h2>
<ol class="routine">
  <li><strong>Review deck first</strong> (10-15 min): clear what is due.</li>
  <li><strong>Skim</strong> the day's one-page sheet (15-20 min). Mark it read.</li>
  <li><strong>Pretest</strong> (10 questions, ~15 min). Do not look anything up.</li>
  <li><strong>Blocks</strong>: for each block watch the Messer videos, read the notes, terms and traps, then take the block quiz.
    80% marks the block mastered; below that, review the misses and retake (you get new questions).</li>
  <li><strong>Activities</strong>: the matching, ordering and scenario tasks are PBQ practice.</li>
  <li><strong>Day exam</strong>: 30 questions, 45 minutes, pass at 80%. Retakes draw new questions.</li>
  <li><strong>Flashcards</strong> for the day's terms, then stop. Sleep.</li>
</ol>
<p>Dec 17-20: one full mock exam per day, then the weak-area drill and the review deck. Dec 21: exam.</p>

<h2>Studying on paper</h2>
<ul>
  <li>Print the <strong>skim sheet</strong> and read it with a pen: circle what you do not know yet.</li>
  <li>Print a <strong>quiz booklet</strong> (30 random questions; the answer key is on the last page, so tear it off first).
    Write your answers on the booklet without looking anything up.</li>
  <li>Then <strong>grade in the app</strong>: open Print center → "Grade a paper booklet", enter your letters, and your misses
    go into the review deck like any other quiz. Each print is a new random draw.</li>
  <li>Write the ports table from memory on a blank sheet, then check it against the printed one.</li>
</ul>

<h2>Exam facts</h2>
<ul>
  <li>CompTIA Security+ <strong>SY0-701</strong>: up to 90 questions (multiple choice + performance-based), 90 minutes,
    passing score 750 on a 100-900 scale (${ext(C.COMPTIA_701, 'CompTIA')}).</li>
  <li>Domains: 1 General Security Concepts 12% · 2 Threats, Vulnerabilities &amp; Mitigations 22% · 3 Security Architecture 18%
    · 4 Security Operations 28% · 5 Security Program Management &amp; Oversight 20%.</li>
  <li>The scaled score on this site's mock exams is an <strong>estimate only</strong>: CompTIA does not publish how raw
    answers turn into the 100-900 score.</li>
</ul>`;

  // port, proto, service, note (secure alternative / what to remember)
  C.PORTS = [
    ['20, 21', 'TCP', 'FTP (data, control)', 'Cleartext. Use SFTP (22) or FTPS (989/990).'],
    ['22', 'TCP', 'SSH, SCP, SFTP', 'Encrypted remote shell and file transfer; replaces Telnet/FTP.'],
    ['23', 'TCP', 'Telnet', 'Cleartext remote shell. Replace with SSH.'],
    ['25', 'TCP', 'SMTP', 'Mail between servers. Secure with STARTTLS or SMTPS.'],
    ['49', 'TCP', 'TACACS+', 'AAA for network devices; encrypts the whole payload.'],
    ['53', 'UDP/TCP', 'DNS', 'TCP for zone transfers and large replies. DNSSEC adds integrity.'],
    ['67, 68', 'UDP', 'DHCP (server, client)', 'Address assignment; watch for rogue DHCP servers.'],
    ['69', 'UDP', 'TFTP', 'No authentication; used for device configs/boot images.'],
    ['80', 'TCP', 'HTTP', 'Cleartext web. Use HTTPS (443).'],
    ['88', 'TCP/UDP', 'Kerberos', 'Ticket-based authentication (Active Directory).'],
    ['110', 'TCP', 'POP3', 'Cleartext mail download. Use POP3S (995).'],
    ['123', 'UDP', 'NTP', 'Time sync: needed for logs, Kerberos and certificates.'],
    ['137-139', 'UDP/TCP', 'NetBIOS', 'Legacy Windows naming/sessions; block at the perimeter.'],
    ['143', 'TCP', 'IMAP', 'Cleartext mail access. Use IMAPS (993).'],
    ['161, 162', 'UDP', 'SNMP (queries, traps)', 'v1/v2c use community strings in cleartext. Use SNMPv3.'],
    ['389', 'TCP/UDP', 'LDAP', 'Directory queries in cleartext. Use LDAPS (636).'],
    ['443', 'TCP', 'HTTPS (HTTP over TLS)', 'Encrypted web; also TLS VPNs and DNS over HTTPS.'],
    ['445', 'TCP', 'SMB', 'Windows file sharing; never expose to the internet.'],
    ['465', 'TCP', 'SMTPS', 'SMTP over implicit TLS.'],
    ['500', 'UDP', 'IKE (IPsec)', 'Key exchange for IPsec VPNs.'],
    ['514', 'UDP', 'Syslog', 'Cleartext log transport. Syslog over TLS uses 6514.'],
    ['587', 'TCP', 'SMTP submission', 'Mail clients sending mail, usually with STARTTLS.'],
    ['636', 'TCP', 'LDAPS', 'LDAP over TLS.'],
    ['853', 'TCP', 'DNS over TLS (DoT)', 'Encrypted DNS queries.'],
    ['989, 990', 'TCP', 'FTPS (data, control)', 'FTP over TLS.'],
    ['993', 'TCP', 'IMAPS', 'IMAP over TLS.'],
    ['995', 'TCP', 'POP3S', 'POP3 over TLS.'],
    ['1433', 'TCP', 'Microsoft SQL Server', 'Database; keep it off the internet.'],
    ['1701', 'UDP', 'L2TP', 'Tunnel with no encryption of its own; paired with IPsec.'],
    ['1723', 'TCP', 'PPTP', 'Legacy VPN with weak security; avoid.'],
    ['1812, 1813', 'UDP', 'RADIUS (auth, accounting)', 'AAA for VPN/Wi-Fi (802.1X); encrypts only the password.'],
    ['3306', 'TCP', 'MySQL', 'Database; keep it off the internet.'],
    ['3389', 'TCP', 'RDP', 'Windows remote desktop; put behind a VPN or jump server.'],
    ['4500', 'UDP', 'IPsec NAT traversal', 'IPsec through NAT devices.'],
    ['5060, 5061', 'TCP/UDP', 'SIP, SIP over TLS', 'VoIP call setup.'],
    ['6514', 'TCP', 'Syslog over TLS', 'Encrypted log transport.'],
  ];

  C.SECURE_PAIRS = [
    ['Telnet (23)', 'SSH (22)'], ['HTTP (80)', 'HTTPS (443)'], ['FTP (20/21)', 'SFTP (22) or FTPS (989/990)'],
    ['LDAP (389)', 'LDAPS (636)'], ['POP3 (110)', 'POP3S (995)'], ['IMAP (143)', 'IMAPS (993)'],
    ['SMTP (25)', 'SMTPS (465) / STARTTLS (587)'], ['SNMPv1/v2c (161)', 'SNMPv3 (161)'], ['Syslog (514)', 'Syslog over TLS (6514)'],
    ['DNS (53)', 'DNSSEC (integrity), DoT (853), DoH (443)'],
  ];
})();
