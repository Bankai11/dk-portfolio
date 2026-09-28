"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Asterisk, Download, Github, Instagram, Linkedin, MessageCircle, MoveRight } from "lucide-react";

const techIcons: Record<string, string> = {
  "Node.js": "/tech/nodejs.svg", JavaScript: "/tech/javascript.svg", "Registry APIs": "/tech/npm.svg",
  FastAPI: "/tech/fastapi.svg", PostgreSQL: "/tech/postgresql.svg", "Redis / ARQ": "/tech/redis.svg",
  Gemini: "/tech/gemini.svg", Docker: "/tech/docker.svg", Python: "/tech/python.svg",
  Flask: "/tech/flask.svg", "Scikit-learn": "/tech/scikitlearn.svg", Scapy: "/tech/python.svg",
};

const projects = [
  {
    number: "01", title: "Dependor", label: "Dependency security analyzer", year: "2025",
    className: "project-lime", mark: "D/", screenshot: "/projects/dependor.png",
    description: "A patent-filed security tool that scans software projects, evaluates package risk, and flags malicious or vulnerable dependencies before installation.",
    tech: ["Node.js", "Static analysis", "Registry APIs", "JavaScript"],
    proof: "Demo analysis: 62/100 package risk score", repo: "https://github.com/Bankai11/dependor",
  },
  {
    number: "02", title: "Outur AI", label: "Autonomous B2B outreach", year: "2026",
    className: "project-blue", mark: "O°", screenshot: "/projects/outur-ai.png",
    description: "A multi-agent platform that handles lead discovery, research, scoring, and personalized outreach through asynchronous AI workflows.",
    tech: ["FastAPI", "PostgreSQL", "Redis / ARQ", "Gemini", "Docker"],
    proof: "Demo run: 30 personalized drafts queued for review", repo: "https://github.com/Bankai11/outur-ai",
  },
  {
    number: "03", title: "IRAS", label: "Incident response automation", year: "2026",
    className: "project-coral project-compact", mark: "IR", screenshot: "/projects/iras.png",
    description: "An AI-powered cybersecurity system that captures network traffic, classifies threats with machine learning, and turns incidents into clear remediation guidance.",
    tech: ["Python", "Flask", "Scapy", "Scikit-learn", "Groq"],
    proof: "Demo dashboard: 3 incidents across 3 severity levels", repo: null,
  },
];

const experience = [
  { company: "Codegnan IT Solutions", initials: "CG", logo: "/companies/codegnan.ico", website: "https://codegnan.com", role: "Java Developer Intern", period: "Jan — Mar 2026", detail: "Built Spring Boot REST APIs and server-side logic, then improved maintainability through refactoring and Git-based collaboration.", accent: "#695cff" },
  { company: "eQuadriga Software", initials: "eQ", logo: "/companies/equadriga.ico", website: "https://www.equadriga.com", role: "Software Intern", period: "Dec 2025 — Jan 2026", detail: "Developed internal Java modules, joined weekly code reviews, and researched DeFi and smart-contract security risks.", accent: "#ff735f" },
  { company: "Shalom Infotech", initials: "SI", logo: null, website: "https://www.shalominfotech.com", role: "Web Development Intern", period: "May — Jun 2025", detail: "Shipped responsive web interfaces while supporting front-end testing, bug fixing, and database migration work.", accent: "#24a66a" },
];

const reveal = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] as const } },
};

export function Portfolio() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <main>
      <motion.div className="progress" style={{ scaleX }} />
      <nav className="nav shell">
          <a className="logo" href="#top" aria-label="Dharaneesh Kesavan home">DK<span>.</span></a>
        <div className="nav-links">
          <a href="#work">Work</a><a href="#patent">Patent</a><a href="#experience">Experience</a><a href="#about">About</a>
        </div>
        <a className="contact-link" href="mailto:dharaneeshk89@gmail.com">Let&apos;s talk <ArrowUpRight size={16} /></a>
      </nav>

      <section className="hero shell" id="top">
        <motion.div className="eyebrow" initial="hidden" animate="visible" variants={reveal}>
          <span className="status-dot" /> Open to software engineering opportunities
        </motion.div>
        <motion.div className="hero-socials" initial="hidden" animate="visible" variants={reveal} transition={{ delay: 0.1 }}>
          <span>Connect</span>
          <a href="https://www.linkedin.com/in/dharaneeshlinkk/" target="_blank" rel="noreferrer" aria-label="LinkedIn"><img src="/social/linkedin.svg" alt="" /></a>
          <a href="https://wa.me/919019145349" target="_blank" rel="noreferrer" aria-label="WhatsApp"><img src="/social/whatsapp.svg" alt="" /></a>
          <a href="https://www.instagram.com/dkn3z" target="_blank" rel="noreferrer" aria-label="Instagram"><img src="/social/instagram.svg" alt="" /></a>
        </motion.div>
        <motion.h1 initial="hidden" animate="visible" variants={reveal} transition={{ delay: 0.08 }}>
          I build intelligent<br />systems that are<br /><em>secure &amp; useful.</em>
        </motion.h1>
        <motion.div className="hero-bottom" initial="hidden" animate="visible" variants={reveal} transition={{ delay: 0.16 }}>
          <div className="hero-intro">
            <span>Hello, I&apos;m</span>
            <strong>Dharaneesh Kesavan</strong>
            <p>Backend &amp; AI developer building reliable APIs, autonomous systems, and security-focused software.</p>
          </div>
          <a className="circle-link" href="#work" aria-label="View selected work"><ArrowDownRight size={26} /></a>
        </motion.div>
        <div className="hero-orbit" aria-hidden="true"><Asterisk size={44} /></div>
      </section>

      <section className="work shell" id="work">
        <motion.div className="section-heading" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.5 }} variants={reveal}>
          <span>Selected work</span><span>(03)</span>
        </motion.div>
        <div className="project-grid">
          {projects.map((project, index) => (
            <motion.article className="project" key={project.title} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={reveal} transition={{ delay: index * 0.08 }}>
              <div className={`project-visual ${project.className}`}>
                <span className="project-mark">{project.mark}</span>
                <span className="project-index">{project.number}</span>
                <div className="project-shape" />
                <div className="project-ui project-ui-real">
                  <div className="ui-top"><span>{project.title} / product capture</span><i/><i/><i/></div>
                  <img src={project.screenshot} alt={`${project.title} working product interface`} />
                </div>
                {project.repo && <a className="project-arrow" href={project.repo} target="_blank" rel="noreferrer" aria-label={`View ${project.title} on GitHub`}><ArrowUpRight /></a>}
              </div>
              <div className="project-meta"><h2>{project.title}</h2><p>{project.label} / {project.year}</p></div>
              <p className="project-description">{project.description}</p>
              <div className="project-proof"><span>Verified from product capture</span>{project.proof}</div>
              <div className="project-tech">{project.tech.map((item) => <span key={item}>{techIcons[item] ? <img src={techIcons[item]} alt="" /> : <b>{item.slice(0, 2)}</b>}<em>{item}</em></span>)}</div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="patent shell" id="patent">
        <motion.div className="section-heading" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.5 }} variants={reveal}>
          <span>Published patent application</span><span>India · 2026</span>
        </motion.div>
        <motion.div className="patent-card" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} variants={reveal}>
          <div className="patent-number"><span>Application no.</span><strong>202641063495 A</strong></div>
          <div className="patent-copy">
            <span className="kicker">Named inventor</span>
            <h2>System for pre-installation dependency analysis with behavioral fingerprinting and generative alternative synthesis.</h2>
            <p>The system evaluates package metadata, dependency compatibility, behavioral fingerprints, maintainer health, and rollback complexity before installation. It can also synthesize native-code alternatives to reduce dependency usage.</p>
          </div>
          <div className="patent-facts"><div><span>Filed</span><strong>20 May 2026</strong></div><div><span>Published</span><strong>29 May 2026</strong></div><div><span>Claims</span><strong>05</strong></div><div><span>Journal</span><strong>22 / 2026</strong></div></div>
        </motion.div>
      </section>

      <section className="experience shell" id="experience">
        <motion.div className="section-heading" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.5 }} variants={reveal}>
          <span>Industry experience</span><span>2025 — 2026</span>
        </motion.div>
        <div className="experience-list">
          {experience.map((item, index) => (
            <motion.article key={item.company} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.4 }} variants={reveal}>
              <span className="experience-number">0{index + 1}</span>
              <a className="company-mark" href={item.website} target="_blank" rel="noreferrer" style={{ "--company-accent": item.accent } as React.CSSProperties}>{item.logo ? <img src={item.logo} alt={`${item.company} logo`} /> : <span>{item.initials}</span>}</a>
              <div className="experience-title"><h3>{item.role}</h3><p>{item.company}</p></div>
              <p className="experience-detail">{item.detail}</p>
              <time>{item.period}</time>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="about shell" id="about">
        <motion.div className="section-heading" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.5 }} variants={reveal}>
          <span>About me</span><span>Trichy, Tamil Nadu</span>
        </motion.div>
        <motion.div className="about-lead" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={reveal}>
          <h2>I turn complex backend problems into <em>clear, dependable products.</em></h2>
          <p>Computer Science &amp; Business Systems student, backend builder, and security-minded AI developer. I like systems that do serious work without feeling complicated.</p>
        </motion.div>
        <div className="about-bento">
          <motion.article className="bento-card bento-skills" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
            <span className="bento-label">Core toolkit</span><h3>What I build with</h3>
            <div className="skill-cloud"><span>Java</span><span>Spring Boot</span><span>Python</span><span>FastAPI</span><span>PostgreSQL</span><span>AI agents</span></div>
          </motion.article>
          <motion.article className="bento-card bento-education" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
            <span className="bento-label">Education</span><strong>2027</strong><h3>B.Tech — CS &amp; Business Systems</h3><p>M. Kumarasamy College of Engineering</p>
          </motion.article>
          <motion.article className="bento-card bento-focus" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
            <span className="bento-label">Current focus</span><h3>Backend engineering<br/>AI systems<br/>Secure software</h3><Asterisk aria-hidden="true" />
          </motion.article>
          <motion.article className="bento-card bento-proof" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
            <span className="bento-label">Proof, not promises</span><div><span><strong>03</strong> internships</span><span><strong>03</strong> flagship builds</span><span><strong>01</strong> patent application</span></div>
          </motion.article>
          <motion.article className="bento-card bento-connect" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
            <span className="bento-label">Connect</span><h3>Let&apos;s stay in touch.</h3>
            <div><a href="https://www.linkedin.com/in/dharaneeshlinkk/" target="_blank" rel="noreferrer"><Linkedin size={19}/>LinkedIn</a><a href="https://wa.me/919019145349" target="_blank" rel="noreferrer"><MessageCircle size={19}/>WhatsApp</a><a href="https://www.instagram.com/dkn3z" target="_blank" rel="noreferrer"><Instagram size={19}/>@dkn3z</a></div>
          </motion.article>
          <motion.a className="bento-card bento-resume" href="/dharaneesh-kesavan-resume.pdf" download initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal}>
            <span className="bento-label">The full story</span><h3>Download my résumé</h3><Download size={30}/>
          </motion.a>
        </div>
      </section>

      <footer className="footer">
        <div className="shell footer-inner">
          <p>Have a role, project, or ambitious idea?</p>
          <a href="mailto:dharaneeshk89@gmail.com">Let&apos;s build something <MoveRight /></a>
          <div className="footer-bottom">
            <span>© 2026 Dharaneesh Kesavan</span>
            <span className="socials"><a href="https://www.linkedin.com/in/dharaneeshlinkk/" target="_blank" rel="noreferrer"><Linkedin size={14}/> LinkedIn</a><a href="https://github.com/Bankai11" target="_blank" rel="noreferrer"><Github size={14}/> GitHub</a></span>
            <a href="#top">Back to top ↑</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
