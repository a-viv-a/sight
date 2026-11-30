import { Component } from "solid-js";
import { useRandom } from "~/rng";
import styles from "./AngelCat.module.css";

const AngelCat: Component = () => {
  const { random, SeedEmbed } = useRandom();
  const angel = random(9) === 0;

  return <>
    <span class={styles.angelCat} role="img" aria-label={angel ? "angel cat" : "cat face"}>
      {angel ? "ꙮ3" : ":3"}
    </span>
    <SeedEmbed />
  </>;
};

export default AngelCat;
