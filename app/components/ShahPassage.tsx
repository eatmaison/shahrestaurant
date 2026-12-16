import type { ReactNode } from "react";
import { ShahArrow } from "./ShahArrow";
import styles from "./ShahPassage.module.css";

type PassageProps = {
  id: string;
  chapter: string;
  name: string;
  description: string;
  links: readonly { label: string; href: string }[];
  children: ReactNode;
};

/** Both the artwork and every destination are in the initial HTML.
 * Only the illustration travels. The links keep a stable reading and tab order. */
export function ShahPassage({ id, chapter, name, description, links, children }: PassageProps) {
  return (
    <section data-shah-passage className={styles.passage} aria-labelledby={id}>
      <div className={styles.stage}>
        <div className={styles.layout}>
          <div className={styles.frame} data-shah-frame>
            <div className={styles.art} data-shah-art>{children}</div>
            <div className={styles.mount} aria-hidden="true" />
          </div>
          <div className={styles.caption}>
            <div>
              <p className={styles.kicker}>{chapter}</p>
              <h2 id={id}>{name}</h2>
            </div>
            <div className={styles.copy}>
              <p>{description}</p>
              <div className={styles.actions}>
                {links.map(({ label, href }) => (
                  <a href={href} key={href}>{label}<ShahArrow /></a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
