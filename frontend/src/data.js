// The data PhilHealth published, from the data folder. The big lists are downloaded only when a page needs them.
import { useEffect, useState } from "react";
import app from "../../data/app.json";

export const { conditions, benefits, medicines } = app;
export const TOPICS = { illnesses: conditions, benefits, medicines }; // everything the search on the first page looks in
export const byId = (list, id) => list.find((x) => x.id === id);
export const medicineNamed = (name) => medicines.find((m) => m.name === name);

const addresses = import.meta.glob(["../../data/rates.json", "../../data/places.json", "../../data/names.json", "../../data/providers/*.json"], { query: "?url", import: "default", eager: true });
const loaded = new Map();

export function useData(name) {
  const [state, setState] = useState(() => ({ data: loaded.get(name) }));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!name) return; // not needed yet
    if (loaded.has(name)) return setState({ data: loaded.get(name) });
    let wanted = true;
    setState({});
    fetch(addresses[`../../data/${name}.json`])
      .then((r) => { if (!r.ok) throw new Error(name); return r.json(); })
      .then((data) => { loaded.set(name, data); if (wanted) setState({ data }); })
      .catch(() => { if (wanted) setState({ failed: true }); });
    return () => { wanted = false; };
  }, [name, attempt]);
  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
