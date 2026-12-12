import type { JSX } from "react";
import { coverSrc } from "../../ports/covers";
import styles from "./Mosaic.module.css";

export interface MosaicProps {
  tiles: string[];
  size: number;
  radius: number;
  gap: number;
}

export function Mosaic({ tiles, size, radius, gap }: MosaicProps): JSX.Element {
  return (
    <span className={styles.mosaic} style={{ width: size, height: size, borderRadius: radius, gap }}>
      {[0, 1, 2, 3].map((slot) =>
        tiles.length > 0 ? (
          <img key={slot} src={coverSrc(tiles[slot % tiles.length], Math.ceil(size / 2), window.devicePixelRatio)} alt="" draggable={false} />
        ) : (
          <span key={slot} className={styles.empty} />
        ),
      )}
    </span>
  );
}
