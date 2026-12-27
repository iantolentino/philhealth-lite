// Things remembered on this device only. Private windows may refuse, and that is fine.
export const remember = (key, value) => { try { localStorage.setItem("phl-" + key, value); } catch { /* not saved */ } };
export const recall = (key) => { try { return localStorage.getItem("phl-" + key) || ""; } catch { return ""; } };
