"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronsDown, Download, Github, Instagram, Linkedin, Mail, MessageCircle, Volume2, VolumeX } from "lucide-react";
import { certifications, contacts, education, internships, patent, profile, projects, skillGroups } from "@/lib/content";
import { createSound, type Sound } from "@/lib/sound";

// One stop per screen. Stop 0 is the kick-off, the last one is the goal.
const STOPS = [
  "Kick-off",
  "Education",
  ...projects.map((p) => p.title),
  "Patent",
  ...internships.map((i) => i.company),
  "Certifications",
  "Skills",
  "Contact",
];
const LAST = STOPS.length - 1;
const FIRST_PROJECT = 2;
const PATENT = FIRST_PROJECT + projects.length;
const FIRST_INTERNSHIP = PATENT + 1;
const CERTS = FIRST_INTERNSHIP + internships.length;
const SKILLS = CERTS + 1;

const NAV = [
  { label: "Kick-off", from: 0, to: 0 },
  { label: "Education", from: 1, to: 1 },
  { label: "Projects", from: FIRST_PROJECT, to: PATENT - 1 },
  { label: "Patent", from: PATENT, to: PATENT },
  { label: "Experience", from: FIRST_INTERNSHIP, to: CERTS - 1 },
  { label: "Certifications", from: CERTS, to: CERTS },
  { label: "Skills", from: SKILLS, to: SKILLS },
  { label: "Contact", from: LAST, to: LAST },
];

const contactIcons = { email: Mail, linkedin: Linkedin, instagram: Instagram, github: Github, whatsapp: MessageCircle };
const minuteOf = (stop: number) => Math.round((stop / LAST) * 90);
const pad = (n: number) => String(n).padStart(2, "0");

export function Portfolio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const soundRef = useRef<Sound | null>(null);
  const progress = useRef(0);
  const stageHeight = useRef(1);
  const [active, setActive] = useState(0);
  const [settled, setSettled] = useState(0);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "failed">("loading");
  // "locked": the browser has not let us make a sound yet (it needs a tap, click or key press).
  const [sound, setSound] = useState<"locked" | "on" | "off">("locked");

  // Scroll position -> progress (0 … LAST). The scene reads it every frame.
  useEffect(() => {
    const measure = () => {
      const stage = document.querySelector<HTMLElement>(".stage");
      stageHeight.current = stage?.offsetHeight || window.innerHeight;
      onScroll();
    };
    const onScroll = () => {
      const t = Math.min(LAST, Math.max(0, window.scrollY / stageHeight.current));
      progress.current = t;
      railRef.current?.style.setProperty("--p", String(t / LAST));
      if (clockRef.current) clockRef.current.textContent = `${pad(Math.round((t / LAST) * 90))}'`;
      setActive(Math.round(t));
      // A card only shows once the ball has (nearly) landed on its stop.
      setSettled(Math.abs(t - Math.round(t)) < 0.14 ? Math.round(t) : -1);
      mainRef.current?.style.setProperty("--hero", String(Math.max(0, 1 - t * 5)));
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Sound: created up front, switched on by the visitor's first tap, click or key press.
  useEffect(() => {
    const engine = createSound();
    soundRef.current = engine;
    const unlock = (event: Event) => {
      if ((event.target as Element | null)?.closest?.(".sound-toggle")) return; // the button handles itself
      if (engine.unlock()) setSound((state) => (state === "locked" ? "on" : state));
    };
    window.addEventListener("pointerup", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("keydown", unlock);
      engine.dispose();
      soundRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const engine = soundRef.current;
    if (!engine) return;
    const next = sound === "on" ? "off" : "on";
    if (next === "on" && !engine.unlock()) return;
    engine.setEnabled(next === "on");
    setSound(next);
    if (next === "on") window.setTimeout(() => engine.play("land"), 120);
  };

  // The 3D scene loads after the text is on screen, so the page is readable immediately.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./pitch-scene")
      .then(({ createPitchScene }) => {
        if (cancelled) return;
        dispose = createPitchScene(canvas, {
          segments: LAST,
          getProgress: () => progress.current,
          onEvent: (event, strength) => soundRef.current?.play(event, strength),
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          initials: profile.initials,
          shirtNumber: profile.shirtNumber,
          onReady: () => setSceneState("ready"),
        }).dispose;
      })
      .catch(() => {
        if (!cancelled) setSceneState("failed");
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  const jump = useCallback((stop: number) => {
    window.scrollTo({ top: stop * stageHeight.current, behavior: "smooth" });
  }, []);

  // Mouse wheel and keyboard: one gesture = one stop. (Touch swipes snap natively.)
  useEffect(() => {
    let target = 0;
    let lastStep = 0;
    const step = (dir: number) => {
      const now = performance.now();
      if (now - lastStep < 620) return; // swallow trackpad inertia
      if (now - lastStep > 1100) target = Math.round(progress.current);
      lastStep = now;
      target = Math.min(LAST, Math.max(0, target + dir));
      jump(target);
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // pinch-zoom
      const card = (event.target as Element | null)?.closest?.(".card");
      if (card && card.scrollHeight > card.clientHeight + 1) {
        const atTop = card.scrollTop <= 0;
        const atBottom = card.scrollTop + card.clientHeight >= card.scrollHeight - 1;
        if ((event.deltaY > 0 && !atBottom) || (event.deltaY < 0 && !atTop)) return; // let the card scroll
      }
      event.preventDefault();
      if (Math.abs(event.deltaY) >= 4) step(event.deltaY > 0 ? 1 : -1);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const onControl = (event.target as Element | null)?.closest?.("a, button, input, textarea, select");
      const dir =
        event.key === "ArrowDown" || event.key === "PageDown" || (event.key === " " && !onControl && !event.shiftKey)
          ? 1
          : event.key === "ArrowUp" || event.key === "PageUp" || (event.key === " " && !onControl && event.shiftKey)
            ? -1
            : 0;
      if (dir) {
        event.preventDefault();
        step(dir);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        target = event.key === "Home" ? 0 : LAST;
        lastStep = performance.now();
        jump(target);
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [jump]);

  const navTo = (stop: number) => {
    soundRef.current?.play("tick");
    jump(stop);
  };

  const stageClass = (stop: number, extra = "") => `stage${extra ? ` ${extra}` : ""}${settled === stop ? " is-active" : ""}`;
  const cardTop = (stop: number, kicker: string) => (
    <header className="card-top">
      <span className="minute">{pad(minuteOf(stop))}&apos;</span>
      <span className="kicker">{kicker}</span>
      <span className="count">
        {pad(stop)}/{pad(LAST)}
      </span>
    </header>
  );

  return (
    <main ref={mainRef} className={`match scene-${sceneState}`}>
      <canvas ref={canvasRef} className="pitch" aria-hidden="true" />
      <div className="shade" aria-hidden="true" />

      <header className="hud">
        <button className="crest" onClick={() => navTo(0)} aria-label="Back to kick-off">
          {profile.initials}
          <b>{profile.shirtNumber}</b>
        </button>
        <nav className="hud-nav" aria-label="Sections">
          {NAV.map((item) => (
            <button
              key={item.label}
              className={active >= item.from && active <= item.to ? "is-current" : ""}
              aria-current={active >= item.from && active <= item.to ? "true" : undefined}
              onClick={() => navTo(item.from)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="hud-board">
          <span className="hud-clock" ref={clockRef} aria-hidden="true">00&apos;</span>
          <span className="hud-stop" aria-hidden="true">{STOPS[active]}</span>
          <button
            className={`sound-toggle is-${sound}`}
            onClick={toggleSound}
            aria-pressed={sound === "on"}
            aria-label={sound === "on" ? "Turn sound off" : "Turn sound on"}
          >
            {sound === "on" ? <Volume2 size={17} /> : <VolumeX size={17} />}
            <span>{sound === "on" ? "Sound on" : sound === "off" ? "Sound off" : "Tap for sound"}</span>
          </button>
        </div>
        {/* every stop is a tappable dot: this is the navigation on phones and tablets */}
        <nav className="rail" ref={railRef} aria-label="Stops">
          <div className="rail-fill" />
          {STOPS.map((label, stop) => (
            <button
              key={label}
              className={stop <= active ? "is-passed" : ""}
              style={{ left: `${(stop / LAST) * 100}%` }}
              aria-label={`Go to ${label}`}
              aria-current={stop === active ? "true" : undefined}
              onClick={() => navTo(stop)}
            />
          ))}
          <span className="rail-ball" aria-hidden="true" />
        </nav>
      </header>

      {/* 0 — kick-off */}
      <section className={stageClass(0, "stage-hero")} id="kickoff">
        <div className="hero-copy">
          <p className="status">
            <i /> {profile.status}
          </p>
          <h1>
            <span>{profile.firstName}</span>
            <span>{profile.lastName}</span>
          </h1>
          <p className="role">
            {profile.role} <span>· {profile.focus}</span>
          </p>
          <p className="tagline">{profile.tagline}</p>
        </div>
        <button className="kick-cue" onClick={() => jump(1)}>
          <span>Scroll to kick the ball</span>
          <ChevronsDown size={20} />
        </button>
      </section>

      {/* education */}
      <section className={stageClass(1)} id="education">
        <article className="card">
          {cardTop(1, "Education")}
          <h2>{education.degree}</h2>
          <p className="lead">{education.school}</p>
          <p className="pill-row">
            <span className="pill pill-lime">{education.year}</span>
            <span className="pill">{education.grade}</span>
          </p>
          <p className="body">{education.note}</p>
        </article>
      </section>

      {/* projects */}
      {projects.map((project, index) => {
        const stop = FIRST_PROJECT + index;
        return (
          <section className={stageClass(stop)} key={project.title} id={index === 0 ? "projects" : undefined}>
            <article className="card">
              {cardTop(stop, `Project ${pad(index + 1)} · ${project.year}`)}
              {project.screenshot && (
                <img className="shot" src={project.screenshot} alt={`${project.title} product interface`} loading="lazy" decoding="async" />
              )}
              <h2>{project.title}</h2>
              <p className="lead">{project.label}</p>
              <p className="body">{project.description}</p>
              <p className="proof">{project.highlight}</p>
              <p className="pill-row">
                {project.tech.map((item) => (
                  <span className="pill" key={item}>{item}</span>
                ))}
              </p>
              <a className="link-button" href={project.link.href} target="_blank" rel="noreferrer">
                {project.link.label} <ArrowUpRight size={16} />
              </a>
            </article>
          </section>
        );
      })}

      {/* patent */}
      <section className={stageClass(PATENT)} id="patent">
        <article className="card card-patent">
          {cardTop(PATENT, patent.status)}
          <p className="patent-number">{patent.number}</p>
          <h2 className="h2-small">{patent.title}</h2>
          <p className="pill-row">
            <span className="pill pill-lime">{patent.role}</span>
            <span className="pill">{patent.office}</span>
          </p>
          <p className="body">{patent.summary}</p>
          <dl className="facts">
            {patent.facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </article>
      </section>

      {/* internships */}
      {internships.map((job, index) => {
        const stop = FIRST_INTERNSHIP + index;
        return (
          <section className={stageClass(stop)} key={job.company} id={index === 0 ? "experience" : undefined}>
            <article className="card">
              {cardTop(stop, `Internship ${pad(index + 1)}`)}
              <div className="club">
                <span className="club-mark">{job.logo ? <img src={job.logo} alt="" /> : job.initials}</span>
                <div>
                  <h2>{job.role}</h2>
                  <p className="lead">{job.company}</p>
                </div>
              </div>
              <p className="pill-row">
                <span className="pill pill-lime">{job.period}</span>
                <span className="pill">{job.place}</span>
              </p>
              <ul className="points">
                {job.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <a className="text-link" href={job.website} target="_blank" rel="noreferrer">
                Company site <ArrowUpRight size={16} />
              </a>
            </article>
          </section>
        );
      })}

      {/* certifications */}
      <section className={stageClass(CERTS)} id="certifications">
        <article className="card">
          {cardTop(CERTS, "Certifications")}
          <h2>Badges earned</h2>
          <ul className="certs">
            {certifications.map((cert) => (
              <li key={cert.title}>
                <span className="cert-issuer">{cert.issuer}</span>
                <b>{cert.title}</b>
                <em>
                  {cert.date}
                  {cert.detail ? ` · ${cert.detail}` : ""}
                </em>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* skills */}
      <section className={stageClass(SKILLS)} id="skills">
        <article className="card">
          {cardTop(SKILLS, "Skills & languages")}
          <h2>What I play with</h2>
          <div className="skills">
            {skillGroups.map((group) => (
              <div key={group.label}>
                <h3>{group.label}</h3>
                <p className="pill-row">
                  {group.items.map((item) => (
                    <span className="pill" key={item}>{item}</span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* goal — contact */}
      <section className={stageClass(LAST, "stage-goal")} id="contact">
        <p className="goal-shout" aria-hidden="true">Goal!</p>
        <article className="card card-goal">
          {cardTop(LAST, "Full time")}
          <h2>Let&apos;s talk.</h2>
          <p className="body">Have a role, a project, or an ambitious idea? Pick a channel.</p>
          <ul className="contacts">
            {contacts.map((contact) => {
              const Icon = contactIcons[contact.kind];
              const external = !contact.href.startsWith("mailto:");
              return (
                <li key={contact.kind}>
                  <a href={contact.href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined}>
                    <Icon size={20} />
                    <span>
                      <b>{contact.label}</b>
                      <em>{contact.value}</em>
                    </span>
                    <ArrowUpRight size={16} />
                  </a>
                </li>
              );
            })}
          </ul>
          <a className="resume" href={profile.resume} download>
            <Download size={18} /> Download résumé
          </a>
        </article>
      </section>
    </main>
  );
}
