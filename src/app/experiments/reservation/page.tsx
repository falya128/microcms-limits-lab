import styles from "../lab.module.css";
import { CAPACITY, PEOPLE } from "./config";
import { Runner } from "./runner";

export default function ReservationPage() {
  return (
    <>
      <h1>予約システム</h1>
      <h2 className="ui-title">
        定員{CAPACITY}人の枠に、{PEOPLE}件の予約が同時に届いたら？
      </h2>
      <div className={styles.grid} style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        <Runner method="check" />
        <Runner method="judge" />
      </div>
    </>
  );
}
