import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import confetti from "canvas-confetti";
import ParticleField from "./components/ParticleField";
import MatrixRain from "./components/MatrixRain";
import { useKonami } from "./hooks/useKonami";
import { playBlip, playSuccess, playWhoosh } from "./utils/sounds";
import "./App.css";

const OPERATIONS = [
  { id: "square", label: "Square", emoji: "²", vibe: "MULTIPLY BY ITSELF" },
  { id: "double", label: "Double", emoji: "×2", vibe: "TWICE THE CHAOS" },
  { id: "celsiusToFahrenheit", label: "°C → °F", emoji: "🌡", vibe: "HEAT IT UP" },
  { id: "tip", label: "20% Tip", emoji: "💸", vibe: "MAKE IT RAIN" },
];

const LOADING_LINES = [
  "Consulting the orb…",
  "Bribing the math gremlins…",
  "Reticulating splines…",
  "Asking the universe nicely…",
  "Spinning up quantum abacus…",
  "Summoning π from the void…",
];

const ORACLE_QUIPS = [
  "The numbers have spoken. Loudly.",
  "Mathematics is just vibes with proofs.",
  "Your result is legally distinct from wrong.",
  "The cosmos approves this calculation.",
  "Warning: result may cause spontaneous dancing.",
  "This number was forged in the heart of a neutron star.",
];

const HYPER_COLORS = ["#ff2d95", "#00f5ff", "#ffe600", "#7b2fff", "#00ff88"];

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fireConfetti(chaos) {
  const scalar = chaos ? 2 : 1;
  confetti({
    particleCount: 80 * scalar,
    spread: 70,
    origin: { y: 0.65 },
    colors: HYPER_COLORS,
  });
  if (chaos) {
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: HYPER_COLORS,
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: HYPER_COLORS,
      });
    }, 150);
  }
}

export default function App() {
  const [value, setValue] = useState(10);
  const [operation, setOperation] = useState("square");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingLine, setLoadingLine] = useState("");
  const [chaos, setChaos] = useState(false);
  const [hyperdrive, setHyperdrive] = useState(false);
  const [matrix, setMatrix] = useState(false);
  const [titleClicks, setTitleClicks] = useState(0);
  const [oracle, setOracle] = useState("");
  const [shake, setShake] = useState(false);
  const [calcCount, setCalcCount] = useState(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 80, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 80, damping: 20 });

  const konamiActive = useKonami(() => {
    setHyperdrive(true);
    setMatrix(true);
    setChaos(true);
    playSuccess();
    fireConfetti(true);
  });

  useEffect(() => {
    const onMove = (e) => {
      mouseX.set((e.clientX / window.innerWidth - 0.5) * 40);
      mouseY.set((e.clientY / window.innerHeight - 0.5) * 40);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [mouseX, mouseY]);

  const hue = useMemo(() => (calcCount * 37) % 360, [calcCount]);

  const handleTitleClick = () => {
    const next = titleClicks + 1;
    setTitleClicks(next);
    playBlip();
    if (next >= 7) {
      setHyperdrive(true);
      fireConfetti(true);
      playSuccess();
    }
  };

  const calculate = useCallback(async () => {
    setError(null);
    setResult(null);
    setLoading(true);
    setLoadingLine(randomFrom(LOADING_LINES));
    playWhoosh();

    const delay = chaos ? 400 + Math.random() * 1200 : 600 + Math.random() * 400;
    await new Promise((r) => setTimeout(r, delay));

    try {
      const res = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value, operation }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The math gremlins rejected you");

      setResult(data);
      setOracle(randomFrom(ORACLE_QUIPS));
      setCalcCount((c) => c + 1);
      fireConfetti(chaos || hyperdrive);
      playSuccess();
      if (chaos) {
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
    } catch (err) {
      setError(err.message);
      playBlip(0.3);
    } finally {
      setLoading(false);
    }
  }, [value, operation, chaos, hyperdrive]);

  const displayResult = result?.result;
  const opMeta = OPERATIONS.find((o) => o.id === operation);

  return (
    <motion.div
      className={`app ${chaos ? "app--chaos" : ""} ${hyperdrive ? "app--hyper" : ""} ${shake ? "app--shake" : ""}`}
      style={{
        "--accent-hue": hue,
        "--mx": springX,
        "--my": springY,
      }}
    >
      {matrix && <MatrixRain />}
      <ParticleField chaos={chaos || hyperdrive} />

      <motion.div
        className="aurora"
        animate={{
          opacity: hyperdrive ? [0.6, 1, 0.6] : 0.5,
          scale: hyperdrive ? [1, 1.2, 1] : 1,
        }}
        transition={{ duration: 3, repeat: Infinity }}
      />

      <main className="stage">
        <motion.header
          className="header"
          style={{ x: springX, y: springY }}
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <motion.h1
            className="title"
            onClick={handleTitleClick}
            whileHover={{ scale: 1.05, rotate: chaos ? [-2, 2, 0] : 0 }}
            whileTap={{ scale: 0.95 }}
            data-konami={konamiActive ? "yes" : "no"}
          >
            <span className="title-glitch" data-text="CHAOS CALCULATOR">
              CHAOS CALCULATOR
            </span>
            <span className="title-sub">∞ demo edition ∞</span>
          </motion.h1>
          {titleClicks > 0 && titleClicks < 7 && (
            <motion.p
              className="title-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {7 - titleClicks} clicks until hyperdrive…
            </motion.p>
          )}
        </motion.header>

        <section className="controls">
          <div className="value-block">
            <label className="label">
              <span>Input number</span>
              <motion.span
                className="value-display"
                key={value}
                initial={{ scale: 1.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                {value}
              </motion.span>
            </label>
            <input
              type="range"
              min="-100"
              max="100"
              step="0.5"
              value={value}
              onChange={(e) => {
                setValue(Number(e.target.value));
                playBlip(0.15);
              }}
              className="slider"
            />
            <input
              type="number"
              value={value}
              onChange={(e) => setValue(Number(e.target.value) || 0)}
              className="number-input"
            />
          </div>

          <div className="ops">
            <p className="label">Choose your destiny</p>
            <motion.div className="op-grid" layout>
              {OPERATIONS.map((op) => (
                <motion.button
                  key={op.id}
                  type="button"
                  layout
                  className={`op-card ${operation === op.id ? "op-card--active" : ""}`}
                  onClick={() => {
                    setOperation(op.id);
                    playBlip();
                  }}
                  whileHover={{ scale: 1.06, rotate: chaos ? Math.random() * 6 - 3 : 0 }}
                  whileTap={{ scale: 0.92 }}
                  animate={
                    operation === op.id
                      ? {
                          boxShadow: [
                            "0 0 20px var(--glow)",
                            "0 0 40px var(--glow)",
                            "0 0 20px var(--glow)",
                          ],
                        }
                      : {}
                  }
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <span className="op-emoji">{op.emoji}</span>
                  <span className="op-label">{op.label}</span>
                  <span className="op-vibe">{op.vibe}</span>
                </motion.button>
              ))}
            </motion.div>
          </div>

          <div className="toggles">
            <button
              type="button"
              className={`toggle ${chaos ? "toggle--on" : ""}`}
              onClick={() => {
                setChaos((c) => !c);
                playBlip();
              }}
            >
              {chaos ? "🌀 CHAOS MODE: ON" : "😌 chaos mode: off"}
            </button>
            <button
              type="button"
              className={`toggle ${matrix ? "toggle--on" : ""}`}
              onClick={() => {
                setMatrix((m) => !m);
                playBlip();
              }}
            >
              {matrix ? "🟩 MATRIX: ON" : "matrix rain: off"}
            </button>
          </div>

          <motion.button
            type="button"
            className="calc-btn"
            onClick={calculate}
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.03 }}
            whileTap={{ scale: loading ? 1 : 0.97 }}
            animate={
              loading
                ? { backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }
                : {}
            }
          >
            {loading ? loadingLine : "⚡ UNLEASH MATHEMATICS ⚡"}
          </motion.button>
        </section>

        <section className="output">
          <AnimatePresence mode="wait">
            {loading && (
              <motion.div
                key="loading"
                className="output-card output-card--loading"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
              >
                <div className="spinner" />
                <p>{loadingLine}</p>
              </motion.div>
            )}

            {!loading && error && (
              <motion.div
                key="error"
                className="output-card output-card--error"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
              >
                <p>💀 {error}</p>
              </motion.div>
            )}

            {!loading && result && (
              <motion.div
                key="result"
                className="output-card output-card--result"
                initial={{ opacity: 0, y: 40, rotateX: -20 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, scale: 0.5 }}
              >
                <p className="result-op">{result.operationLabel}</p>
                <motion.p
                  className="result-number"
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.3, 1] }}
                  transition={{ type: "spring", stiffness: 200 }}
                >
                  {typeof displayResult === "number"
                    ? displayResult.toLocaleString(undefined, {
                        maximumFractionDigits: 6,
                      })
                    : displayResult}
                </motion.p>
                <p className="result-meta">
                  {result.input} → {opMeta?.emoji} → boom
                </p>
                {oracle && <p className="oracle">🔮 {oracle}</p>}
              </motion.div>
            )}

            {!loading && !result && !error && (
              <motion.div
                key="idle"
                className="output-card output-card--idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <p>Waiting for numeric destiny…</p>
                <p className="idle-hint">Try chaos mode. Try the Konami code. Try both.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <footer className="footer">
          <span>calculations performed: {calcCount}</span>
          <span>server: your LAN • api: /api/calculate</span>
        </footer>
      </main>
    </motion.div>
  );
}
