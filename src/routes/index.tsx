import { Component, createSignal, Index, lazy, ParentComponent, Suspense } from "solid-js";
import styles from "./index.module.css"
import NavArrow from "~/components/NavArrow";
import Toml from "~/components/Toml";
import { clientOnly } from "@solidjs/start";
import Metadata from "~/components/Metadata";
import Signature from "~/components/Signature";
import AngelCat from "~/components/AngelCat";

const Email: Component<{ address: string }> = props => {
  const at = () => props.address.indexOf("@");
  return <a class={styles.email} href={`mailto:${props.address}`} title={props.address}>
    <span class={styles.visuallyHidden}>{props.address.slice(0, at())}</span>{props.address.slice(at())}
  </a>
}

const pronounsList = [
  "she",
  "her",
  "hers",
  "herself",

  "hereditary",
  "heretic",
  "hertz",
  "hermit",
  "hermetically sealed",
  "herb",

  "she",
  "sheaf",
  "shell",
  "sherbert",
  "sherlock",
  "shelldrake",
  "sheep herder",
  "shadow",
  "shamrock",
] as const

const pronounStyles: Partial<Record<string, string>> = {
  "sherbert": styles.misspelled,
}

const punctuationMark = [
  ".", ".", ".", "…", "!", ".", "?", "‽"
]

const Pronoun: Component<{ ref?: (el: HTMLSpanElement) => void }> = props => {
  const [pronouns, setPronouns] = createSignal<Array<typeof pronounsList[number]>>([pronounsList[0]]);

  const inc = () => {
    setPronouns(p =>
      [...p, pronounsList[p.length % pronounsList.length]])
  }

  // not a <button>: those are inline-block, so .single's rotate would apply
  return <span
    ref={props.ref}
    role="button"
    tabindex="0"
    onClick={inc}
    onKeyDown={e => {
      if (e.key !== "Enter" && e.key !== " ") return
      e.preventDefault()
      inc()
    }}
    classList={{
    [styles.pronoun]: true,
    [styles.single]: pronouns().length <= 1
  }}>
    <Index each={pronouns()}>{(entry, i) =>
      <>{i > 0 && " / "}<span class={pronounStyles[entry()]}>{entry()}</span></>
    }</Index>{punctuationMark[pronouns().length % punctuationMark.length]}
  </span>
}

const PronounHint: ParentComponent<{ pronoun: () => HTMLElement }> = props => {
  const flash = () => {
    const el = props.pronoun()
    el.classList.remove(styles.beckon)
    void el.offsetWidth
    el.classList.add(styles.beckon)
    setTimeout(() => el.classList.remove(styles.beckon), 1500)
  }
  const beckon = () => {
    const el = props.pronoun()
    const { top, bottom } = el.getBoundingClientRect()
    if (top >= 0 && bottom <= innerHeight) return flash()
    const smooth = matchMedia("(prefers-reduced-motion: no-preference)").matches
    el.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" })
    if (!smooth) return flash()
    // the timeout covers browsers without scrollend
    const landed = () => {
      removeEventListener("scrollend", landed)
      clearTimeout(fallback)
      setTimeout(flash, 250)
    }
    addEventListener("scrollend", landed)
    const fallback = setTimeout(() => {
      removeEventListener("scrollend", landed)
      flash()
    }, 1500)
  }
  return <span class={styles.pronounHint} onClick={beckon}>{props.children}</span>
}

const A: ParentComponent<{ href: string, class?: string }> = props =>
  <a href={props.href} target="_blank" rel="noopener noreferrer" class={`${styles.subtle} ${props.class ?? ""}`}>{props.children}</a>

// https://www.swift.org/assets/images/icon-swift.svg
const SwiftIcon: Component = () =>
  <svg class={styles.swiftIcon} viewBox="0.14 0.96 15.73 14.08" aria-hidden="true">
    <path fill="currentColor" transform="matrix(.351937 0 0 .351937 -1.96558 -2.00601)" d="m46.955 36.578c-.002-.002-.003-.003-.005-.005.066-.223.134-.445.191-.673 2.46-9.799-3.543-21.384-13.701-27.484 4.452 6.035 6.42 13.344 4.671 19.735-.156.571-.343 1.118-.55 1.65-.225-.148-.509-.316-.889-.526 0 0-10.104-6.238-21.055-17.273-.288-.29 5.839 8.757 12.793 16.104-3.276-1.839-12.406-8.482-18.186-13.772.71 1.185 1.555 2.325 2.483 3.423 4.827 6.121 11.121 13.673 18.662 19.473-5.298 3.242-12.785 3.494-20.239.003-1.844-.864-3.577-1.907-5.182-3.091 3.156 5.047 8.015 9.401 13.93 11.943 7.054 3.032 14.068 2.826 19.292.05l-.004.006c.024-.015.054-.031.079-.047.214-.115.427-.232.636-.356 2.51-1.303 7.467-2.625 10.129 2.553.651 1.267 2.036-5.448-3.055-11.713z" />
  </svg>

// Gallery does enough main thread work inside an effect (canvas painting) to cause FOUC so load it client only
// this defers rendering to after hydration
const Gallery = clientOnly(async () => ({
  default: ((await import("~/components/Pixel")).Gallery)
}))

export default function Home() {
  let landing!: HTMLDivElement;
  let pronoun!: HTMLSpanElement;
  let details!: HTMLDivElement;

  return (
    <main>
      <div class={styles.card} ref={landing}>
        <Metadata 
          description="Compiler engineer. We should get in touch!"
          canonical="https://aviva.gay"
        />
        <div class={styles.signed}>
          <h1 class={styles.name}>
            <a href="mailto:aviva@rubenfamily.com" tabindex="-1" aria-hidden="true" class={styles.signatureLink}>
              <Signature />
            </a>
            <span class={styles.visuallyHidden}>Aviva Ruben</span>
          </h1>
          <Email address="aviva@rubenfamily.com" />
        </div>
        <NavArrow goto={() => details} direction="down" />
      </div>
      <div class={styles.page} ref={details}>
        <NavArrow goto={() => landing} direction="up" />
        <p>
          I do my best to work on the <A href="https://www.swift.org/" class={styles.swift}><SwiftIcon />Swift</A> compiler. <Pronoun ref={el => pronoun = el} /> I love backpacking, running, ttrpgs, board games, programming.
          Sometimes I take photos or make earrings.
          We should get in touch! I'm on indefinite break from "the internet", so all my social media is inactive. If you are in SF we should get coffee{"\u00a0"}<AngelCat />
        </p>
        <Toml.File>
          <Toml.Group head="contact-info">
            {/*<Toml.KV key="bluesky" val="aviva.gay" link="https://deer.social/profile/did:plc:jx4g6baqkwdlonylsetvpu7c" />*/}
            {/*<Toml.KV key="discord" val="a.viv.a" />*/}
            <Toml.KV key="github" val="a-viv-a" link="https://github.com/a-viv-a" />
            {/*<Toml.KV key="tangled" val="aviva.gay" link="https://tangled.org/did:plc:jx4g6baqkwdlonylsetvpu7c" />*/}
            <Toml.Comment>ask for phone/signal!</Toml.Comment>
            <Toml.KV key="email" val="aviva@rubenfamily.com" link="mailto:aviva@rubenfamily.com" />
          </Toml.Group>
        </Toml.File>
        <p>
        You can find a couple (old) projects on my <A href="https://github.com/a-viv-a">github</A>,
        including the <A href="https://github.com/a-viv-a/sight">source for this website</A>.
        I've written one <A href="https://whtwnd.com/aviva.gay">blog post on whitewind</A>, I'd like to write more about PL.
        You should go <PronounHint pronoun={() => pronoun}>click on my pronoun</PronounHint> to unlock more pronouns {"<3"}
        </p>
        {/*
        suspense will trip when awaiting the import
        the suspense will resolve before the gallery is rendered so we need both fallbacks
        this ensures no flashes and that SSR includes the fallback
        */}
        <Suspense fallback={<code class={styles.center}>loading gallery...</code>}>
          <Gallery goto="/" fallback={<code class={styles.center}>loading gallery...</code>} />
        </Suspense>
      </div>
    </main>
  );
}
