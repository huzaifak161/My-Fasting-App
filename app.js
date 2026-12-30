(() => {
  const KEY = "mfc_v3";
  const today = () => new Date().toISOString().slice(0, 10);
  const def = () => ({
    onboarded: false, weight: 116, goal: 90, height: 172.7,
    waterTarget: 3000, calTarget: 2000,
    start: "21:00", end: "09:00", ratio: "12:12",
    weights: [{ d: today(), w: 116 }], water: [], meals: []
  });
  let s = { ...def(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  const save = () => localStorage.setItem(KEY, JSON.stringify(s));
  const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const addHrs = (t, h) => { const x = (toMin(t) + h * 60) % 1440; return `${String(Math.floor(x/60)).padStart(2,"0")}:${String(x%60).padStart(2,"0")}`; };
  const fmt = sec => [3600, 60, 1].map((u, i) => String(i ? Math.floor((sec % (u*60)) / u) : Math.floor(sec / u)).padStart(2, "0")).join(":");

  function openQuiz() { document.getElementById("quizCard").classList.remove("hide"); }
  document.getElementById("qSave").onclick = () => {
    const w = +document.getElementById("qW").value || 116;
    const h = +document.getElementById("qH").value || 172.7;
    const g = +document.getElementById("qG").value || 90;
    const d = document.getElementById("qD").value || "21:00";
    const e = document.getElementById("qE").value;
    const bmi = w / ((h / 100) ** 2);
    const hrs = e === "experienced" && bmi >= 22 ? 16 : e === "some" && bmi >= 25 ? 14 : 12;
    s = { ...s, onboarded: true, weight: w, height: h, goal: g, start: d, end: addHrs(d, hrs), ratio: `${hrs}:${24-hrs}`, waterTarget: Math.min(4000, Math.max(2000, Math.round(w*30/250)*250)) };
    s.weights.push({ d: today(), w });
    save(); document.getElementById("quizCard").classList.add("hide"); render();
  };

  function render() {
    const bmi = (s.weight / ((s.height / 100) ** 2)).toFixed(1);
    const wSum = s.water.filter(x => x.d === today()).reduce((a, b) => a + b.ml, 0);
    const mToday = s.meals.filter(x => x.d === today());
    const cSum = mToday.reduce((a, b) => a + b.c, 0);
    document.getElementById("planBadge").textContent = `${s.ratio} Plan`;
    document.getElementById("kpiW").textContent = `${s.weight} kg`;
    document.getElementById("kpiBmi").textContent = `BMI ${bmi} • Goal ${s.goal}`;
    document.getElementById("kpiWater").textContent = `${wSum} / ${s.waterTarget} ml`;
    document.getElementById("kpiCals").textContent = `${cSum} / ${s.calTarget} kcal`;
    document.getElementById("mealList").innerHTML = mToday.slice(0, 5).map(m => `<div class="item"><span>${m.n}</span><strong>${m.c} kcal</strong></div>`).join("");
    document.getElementById("wList").innerHTML = [...s.weights].reverse().slice(0, 8).map(x => `<div class="item"><span>${x.d}</span><strong>${x.w} kg</strong></div>`).join("");
  }

  function tick() {
    const now = new Date(), cur = now.getHours()*3600 + now.getMinutes()*60 + now.getSeconds();
    const st = toMin(s.start)*60, en = toMin(s.end)*60, day = 86400;
    const fastLen = ((en - st) % day + day) % day || day, eatLen = day - fastLen;
    const fasting = st < en ? (cur >= st && cur < en) : (cur >= st || cur < en);
    const elapsed = fasting ? ((cur - st) % day + day) % day : ((cur - en) % day + day) % day;
    const total = fasting ? fastLen : eatLen;
    document.getElementById("statusBadge").textContent = fasting ? "You're Fasting" : "Eating Window";
    document.getElementById("countdown").textContent = fmt(Math.max(0, total - elapsed));
    document.getElementById("windowText").textContent = `${s.start} → ${s.end}`;
    document.getElementById("timerBar").style.width = `${Math.min(100, (elapsed/total)*100)}%`;
  }

  window.MFC = {
    tab: t => ["home","progress","settings"].forEach(id => {
      document.getElementById("view-"+id).classList.toggle("hide", id !== t);
      document.getElementById("tab-"+id).classList.toggle("active", id === t);
    }),
    addWater: ml => { s.water.push({ d: today(), ml }); save(); render(); },
    addMeal: () => { const n = mealName.value.trim(), c = +mealCal.value||0; if (!n) return; s.meals.push({ d: today(), n, c }); mealName.value = mealCal.value = ""; save(); render(); },
    addWeight: () => { const w = +wInput.value; if (!w) return; s.weight = w; s.weights.push({ d: today(), w }); wInput.value = ""; save(); render(); },
    setPreset: (start, end) => { s.start = start; s.end = end; save(); tick(); },
    openQuiz,
    backup: () => {
      const f = new File([JSON.stringify(s, null, 2)], `MyFastingCompanion_Backup_${today()}.json`, { type: "application/json" });
      if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(()=>{});
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    },
    restore: e => { const r = new FileReader(); r.onload = () => { try { s = { ...def(), ...JSON.parse(r.result), onboarded: true }; save(); render(); tick(); } catch { alert("Invalid JSON"); } }; r.readAsText(e.target.files[0]); }
  };

  if (!s.onboarded) openQuiz();
  render(); tick(); setInterval(tick, 1000);
})();