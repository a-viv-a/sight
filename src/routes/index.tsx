import { Component, createSignal, Index, lazy, ParentComponent, Suspense } from "solid-js";
import styles from "./index.module.css"
import NavArrow from "~/components/NavArrow";
import Toml from "~/components/Toml";
import { clientOnly } from "@solidjs/start";
import Metadata from "~/components/Metadata";
import Signature from "~/components/Signature";
import AngelCat from "~/components/AngelCat";

// sits under the signature, which already reads as the local part, so only the domain shows.
// the local part is still there for screen readers, find in page, and copying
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

const Pronoun: Component = props => {
  const [pronouns, setPronouns] = createSignal<Array<typeof pronounsList[number]>>([pronounsList[0]]);

  const inc = () => {
    setPronouns(p =>
      [...p, pronounsList[p.length % pronounsList.length]])
  }

  return <span onClick={inc} classList={{
    [styles.pronoun]: true,
    [styles.single]: pronouns().length <= 1
  }}>
    <Index each={pronouns()}>{(entry, i) =>
      <>{i > 0 && " / "}<span class={pronounStyles[entry()]}>{entry()}</span></>
    }</Index>{punctuationMark[pronouns().length % punctuationMark.length]}
  </span>
}

const A: ParentComponent<{href: string}> = props => <a href={props.href} target="_blank" rel="noopener noreferrer" class={styles.subtle}>{props.children}</a>

// Gallery does enough main thread work inside an effect (canvas painting) to cause FOUC so load it client only
// this defers rendering to after hydration
const Gallery = clientOnly(async () => ({
  default: ((await import("~/components/Pixel")).Gallery)
}))

export default function Home() {
  let landing!: HTMLDivElement;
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
            {/* a second way to click through to the email. the link below is the one
                screen readers and keyboards get, so this one stays out of their way */}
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
          I do my best to work on the Swift compiler. <Pronoun /> I love backpacking, running, ttrpgs, board games, programming.
          Sometimes I take photos or make earrings.
          We should get in touch! If you are in SF we should get coffee{"\u00a0"}<AngelCat />
        </p>
        <Toml.File>
          <Toml.Group head="contact-info">
            {/*<Toml.KV key="bluesky" val="aviva.gay" link="https://deer.social/profile/did:plc:jx4g6baqkwdlonylsetvpu7c" />*/}
            <Toml.KV key="discord" val="a.viv.a" />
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
        You should go click on my pronoun to unlock more pronouns {"<3"}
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
