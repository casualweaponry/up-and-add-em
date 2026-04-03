import { useState, useEffect, useRef, useCallback } from "react";

// ─── Sound Engine ────────────────────────────────────────────────────────────
function useSoundEngine() {
  const ctxRef = useRef(null);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctxRef.current.state === "suspended") {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const playCorrect = useCallback((zoneIndex) => {
    const ctx = getCtx();
    const t = ctx.currentTime;
    const freqs = [523, 659, 784]; // C5, E5, G5 — major chord arp
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = zoneIndex >= 3 ? "square" : "sine";
      osc.frequency.setValueAtTime(freq, t + i * 0.07);
      gain.gain.setValueAtTime(0.18, t + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.25);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.3);
    });
  }, [getCtx]);

  const playWrong = useCallback(() => {
    const ctx = getCtx();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.3);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.start(t);
    osc.stop(t + 0.4);
  }, [getCtx]);

  const playZoneUnlock = useCallback((zoneIndex) => {
    const ctx = getCtx();
    const t = ctx.currentTime;
    // Rising fanfare
    const melody = zoneIndex >= 3
      ? [220, 277, 330, 415, 523] // minor/eerie for cyberpunk+
      : [392, 494, 587, 740, 880]; // major bright
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = zoneIndex >= 3 ? "square" : "triangle";
      osc.frequency.setValueAtTime(freq, t + i * 0.1);
      gain.gain.setValueAtTime(0.15, t + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.4);
      osc.start(t + i * 0.1);
      osc.stop(t + i * 0.1 + 0.45);
    });
  }, [getCtx]);

  const playStreakSound = useCallback(() => {
    const ctx = getCtx();
    const t = ctx.currentTime;
    // Energetic ascending riff
    [330, 392, 494, 587, 698, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t + i * 0.055);
      gain.gain.setValueAtTime(0.14, t + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.2);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.25);
    });
  }, [getCtx]);

  const speakAddEmUp = useCallback(() => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance("Add 'em up!");
    utter.rate = 1.05;
    utter.pitch = 1.2;
    utter.volume = 1;
    // Pick a voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v =>
      v.name.toLowerCase().includes("google") ||
      v.name.toLowerCase().includes("samantha") ||
      v.name.toLowerCase().includes("alex")
    );
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  }, []);

  return { playCorrect, playWrong, playZoneUnlock, playStreakSound, speakAddEmUp };
}

// ─── Title Music ──────────────────────────────────────────────────────────────
function useTitleMusic() {
  const ctxRef = useRef(null);
  const nodesRef = useRef([]);
  const masterGainRef = useRef(null);
  const loopRef = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(loopRef.current);
    nodesRef.current.forEach(n => { try { n.stop(); } catch(_) {} });
    nodesRef.current = [];
    if (ctxRef.current) { try { ctxRef.current.close(); } catch(_) {} ctxRef.current = null; }
  }, []);

  const playLoop = useCallback((ctx, master) => {
    const BPM = 126;
    const beat = 60 / BPM;
    const bar = beat * 4;
    const loopLen = bar * 2; // 2-bar loop
    const t0 = ctx.currentTime;
    const nodes = [];

    // ── Bass (triangle) ──
    const bassLine = [65.41,0, 65.41,0.5, 77.78,1, 65.41,1.5, 58.27,2, 65.41,2.5, 73.42,3, 65.41,3.5];
    for (let i = 0; i < bassLine.length; i += 2) {
      const freq = bassLine[i], off = bassLine[i+1];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle"; osc.frequency.value = freq * 2;
      osc.connect(g); g.connect(master);
      const t = t0 + off * beat;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.4);
      osc.start(t); osc.stop(t + beat * 0.45);
      nodes.push(osc);
    }

    // ── Melody (square, 8-bit) ──
    const mel = [[523.25,0],[null,0.5],[659.25,1],[587.33,1.5],[523.25,2],[392,2.5],[440,3],[null,3.5],[523.25,4],[null,4.5],[698.46,5],[659.25,5.5],[587.33,6],[523.25,6.5],[440,7],[392,7.5]];
    mel.forEach(([freq, off]) => {
      if (!freq) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square"; osc.frequency.value = freq;
      osc.connect(g); g.connect(master);
      const t = t0 + off * beat * 0.5;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.38);
      osc.start(t); osc.stop(t + beat * 0.4);
      nodes.push(osc);
    });

    // ── Pad chords (sine) ──
    [[261.63,329.63,392],[220,277.18,329.63],[246.94,311.13,369.99],[261.63,329.63,392]].forEach((chord, ci) => {
      chord.forEach(freq => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine"; osc.frequency.value = freq;
        osc.connect(g); g.connect(master);
        const t = t0 + ci * bar * 0.5;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.1);
        g.gain.setValueAtTime(0.055, t + bar * 0.44);
        g.gain.exponentialRampToValueAtTime(0.001, t + bar * 0.5);
        osc.start(t); osc.stop(t + bar * 0.52);
        nodes.push(osc);
      });
    });

    // ── Hi-hats ──
    for (let i = 0; i < 16; i++) {
      const bufSize = Math.floor(ctx.sampleRate * 0.035);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < bufSize; j++) d[j] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 8000;
      const g = ctx.createGain();
      src.connect(hp); hp.connect(g); g.connect(master);
      const t = t0 + i * beat * 0.5;
      g.gain.setValueAtTime(i % 2 === 0 ? 0.15 : 0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      src.start(t); src.stop(t + 0.04);
      nodes.push(src);
    }

    // ── Kick ──
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      const t = t0 + i * bar * 0.5;
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.14);
      osc.connect(g); g.connect(master);
      g.gain.setValueAtTime(0.45, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.start(t); osc.stop(t + 0.2);
      nodes.push(osc);
    }

    nodesRef.current = [...nodesRef.current, ...nodes];
    // Schedule next loop
    const msUntilLoop = (loopLen - 0.05) * 1000;
    loopRef.current = setTimeout(() => {
      if (ctxRef.current) playLoop(ctxRef.current, masterGainRef.current);
    }, msUntilLoop);
  }, []);

  const start = useCallback(() => {
    stop();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctxRef.current = ctx;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 1.2);
    master.connect(ctx.destination);
    masterGainRef.current = master;
    playLoop(ctx, master);
  }, [stop, playLoop]);

  const fadeOut = useCallback(() => {
    clearTimeout(loopRef.current);
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.cancelScheduledValues(ctxRef.current.currentTime);
      masterGainRef.current.gain.linearRampToValueAtTime(0.001, ctxRef.current.currentTime + 0.9);
    }
    setTimeout(stop, 1000);
  }, [stop]);

  useEffect(() => () => stop(), [stop]);
  return { start, fadeOut };
}

// ─── High Scores ─────────────────────────────────────────────────────────────
const HS_KEY = "upandaddem_scores";
const MAX_SCORES = 10;

function useHighScores() {
  const load = () => {
    try { return JSON.parse(localStorage.getItem(HS_KEY)) || []; }
    catch { return []; }
  };
  const save = (name, score, zone, difficulty) => {
    const existing = load();
    const entry = { name: name.trim().toUpperCase().slice(0,12) || "???", score, zone, difficulty, date: new Date().toLocaleDateString() };
    const updated = [...existing, entry].sort((a,b) => b.score - a.score).slice(0, MAX_SCORES);
    try { localStorage.setItem(HS_KEY, JSON.stringify(updated)); } catch {}
    return updated;
  };
  const getRank = (score) => {
    const all = load();
    return all.filter(e => e.score > score).length + 1;
  };
  return { load, save, getRank };
}

// ─── Name Entry Screen ────────────────────────────────────────────────────────
function NameEntry({ onConfirm }) {
  const [name, setName] = useState("");
  const [shake, setShake] = useState(false);

  const handleGo = () => {
    if (!name.trim()) { setShake(true); setTimeout(() => setShake(false), 500); return; }
    onConfirm(name.trim().toUpperCase().slice(0,12));
  };

  return (
    <div style={{
      minHeight:"100vh", background:"#0d0208",
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      fontFamily:"'Courier New', monospace", position:"relative", overflow:"hidden",
    }}>
      <style>{`
        @keyframes nameShake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-8px)} 75%{transform:translateX(8px)} }
        @keyframes nameFadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        @keyframes nameCursor { 0%,100%{opacity:1} 50%{opacity:0} }
        .ne-fadeup { animation: nameFadeUp 0.5s ease forwards; }
        .ne-shake { animation: nameShake 0.4s ease; }
        .ne-cursor { animation: nameCursor 1s step-end infinite; }
        @keyframes gridScroll { 0%{transform:translateY(0)} 100%{transform:translateY(60px)} }
      `}</style>
      <div style={{position:"absolute",inset:0,overflow:"hidden",opacity:0.07,
        backgroundImage:"linear-gradient(#ff2060 1px,transparent 1px),linear-gradient(90deg,#ff2060 1px,transparent 1px)",
        backgroundSize:"44px 44px", animation:"gridScroll 2s linear infinite"}}/>

      <div className="ne-fadeup" style={{textAlign:"center",position:"relative",zIndex:2,padding:"24px 20px",maxWidth:"420px",width:"100%"}}>
        <div style={{fontSize:"11px",color:"#ff206066",letterSpacing:"5px",marginBottom:"24px"}}>
          BEFORE WE BEGIN
        </div>
        <h2 style={{fontFamily:"'Georgia',serif",fontSize:"clamp(28px,8vw,48px)",color:"#ff2060",margin:"0 0 8px",letterSpacing:"3px"}}>
          ENTER YOUR NAME
        </h2>
        <div style={{fontSize:"11px",color:"#ff206055",letterSpacing:"3px",marginBottom:"40px"}}>
          FOR THE LEADERBOARD
        </div>

        <div className={shake ? "ne-shake" : ""} style={{position:"relative"}}>
          <input
            autoFocus
            maxLength={12}
            value={name}
            onChange={e => setName(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === "Enter" && handleGo()}
            placeholder="YOUR NAME"
            style={{
              width:"100%", boxSizing:"border-box",
              padding:"16px 20px",
              fontSize:"24px",
              fontFamily:"'Courier New',monospace",
              letterSpacing:"6px",
              textAlign:"center",
              background:"#15000a",
              color:"#ff2060",
              border:"1px solid #ff206055",
              borderRadius:"2px",
              outline:"none",
              caretColor:"#ff2060",
            }}
          />
          <div style={{marginTop:"8px",fontSize:"10px",color:"#ff206033",letterSpacing:"2px"}}>
            {name.length}/12 CHARACTERS
          </div>
        </div>

        <button
          onClick={handleGo}
          style={{
            marginTop:"28px",
            padding:"14px 52px",
            fontSize:"14px",
            fontFamily:"'Courier New',monospace",
            letterSpacing:"5px",
            background: name.trim() ? "#ff2060" : "#330010",
            color: name.trim() ? "#0d0208" : "#ff206044",
            border:"none", borderRadius:"2px",
            cursor: name.trim() ? "pointer" : "default",
            fontWeight:"bold",
            transition:"all 0.2s",
            boxShadow: name.trim() ? "0 0 20px #ff206055" : "none",
          }}
        >
          LET'S GO →
        </button>

        <div style={{marginTop:"20px",fontSize:"10px",color:"#ff206028",letterSpacing:"2px"}}>
          MAX 12 CHARACTERS — ALL CAPS AUTO
        </div>
      </div>
    </div>
  );
}

// ─── High Score Screen ────────────────────────────────────────────────────────
function HighScoreScreen({ scores, lastEntry, onBack, onPlay }) {
  const DIFF_ICONS = { kid:"🧸", normal:"🎓", hard:"💀" };
  const ZONE_NAMES = ["—","NORMAL","OFF...","WIZARD","CYBER","V O I D"];

  return (
    <div style={{
      minHeight:"100vh", background:"#0d0208",
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      fontFamily:"'Courier New', monospace", position:"relative", overflow:"hidden",
      padding:"24px 16px",
    }}>
      <style>{`
        @keyframes rowIn { from{opacity:0;transform:translateX(-20px)} to{opacity:1;transform:translateX(0)} }
        @keyframes rankGlow { 0%,100%{text-shadow:0 0 10px #ff206099} 50%{text-shadow:0 0 24px #ff2060ff,0 0 4px #fff} }
        @keyframes gridScroll { 0%{transform:translateY(0)} 100%{transform:translateY(60px)} }
        .hs-row { animation: rowIn 0.35s ease forwards; opacity:0; }
        .hs-rank1 { animation: rankGlow 2s ease-in-out infinite; }
      `}</style>
      <div style={{position:"absolute",inset:0,overflow:"hidden",opacity:0.07,
        backgroundImage:"linear-gradient(#ff2060 1px,transparent 1px),linear-gradient(90deg,#ff2060 1px,transparent 1px)",
        backgroundSize:"44px 44px", animation:"gridScroll 2s linear infinite"}}/>

      <div style={{position:"relative",zIndex:2,width:"100%",maxWidth:"520px"}}>
        <div style={{textAlign:"center",marginBottom:"28px"}}>
          <h2 style={{fontFamily:"'Georgia',serif",fontSize:"clamp(28px,8vw,52px)",color:"#ff2060",margin:"0 0 6px",letterSpacing:"4px"}}>
            HIGH SCORES
          </h2>
          <div style={{fontSize:"10px",color:"#ff206044",letterSpacing:"4px"}}>TOP {MAX_SCORES} ALL-TIME</div>
        </div>

        {/* Last run callout */}
        {lastEntry && (
          <div style={{
            padding:"12px 18px", marginBottom:"20px",
            border:"1px solid #ff206044", background:"#ff20600d", borderRadius:"2px",
            display:"flex", justifyContent:"space-between", alignItems:"center",
            fontSize:"12px", color:"#ff2060aa", letterSpacing:"2px",
          }}>
            <span>YOUR LAST RUN</span>
            <span style={{color:"#ff2060",fontWeight:"bold"}}>{lastEntry.score} PTS — ZONE {lastEntry.zone} {DIFF_ICONS[lastEntry.difficulty]}</span>
          </div>
        )}

        {scores.length === 0 ? (
          <div style={{textAlign:"center",padding:"40px",color:"#ff206033",fontSize:"12px",letterSpacing:"3px"}}>
            NO SCORES YET<br/><br/>BE THE FIRST
          </div>
        ) : (
          <div style={{display:"flex",flexDirection:"column",gap:"6px"}}>
            {/* Header */}
            <div style={{display:"grid",gridTemplateColumns:"36px 1fr 70px 70px 60px",gap:"8px",
              padding:"6px 12px",fontSize:"9px",color:"#ff206044",letterSpacing:"3px",borderBottom:"1px solid #ff206022"}}>
              <span>#</span><span>NAME</span><span style={{textAlign:"right"}}>SCORE</span><span style={{textAlign:"center"}}>ZONE</span><span style={{textAlign:"center"}}>DIFF</span>
            </div>
            {scores.map((e, i) => {
              const isNew = lastEntry && e.name === lastEntry.name && e.score === lastEntry.score && e.date === lastEntry.date;
              const rankColors = ["#ffd700","#c0c0c0","#cd7f32"];
              const col = rankColors[i] || "#ff206077";
              return (
                <div key={i} className={`hs-row ${i === 0 ? "hs-rank1" : ""}`}
                  style={{
                    animationDelay:`${i*0.06}s`,
                    display:"grid", gridTemplateColumns:"36px 1fr 70px 70px 60px", gap:"8px",
                    padding:"10px 12px",
                    background: isNew ? "#ff20600f" : i % 2 === 0 ? "#ffffff04" : "transparent",
                    border: isNew ? "1px solid #ff206033" : "1px solid transparent",
                    borderRadius:"2px",
                    alignItems:"center",
                  }}>
                  <span style={{fontSize:"14px",fontWeight:"bold",color:col}}>{i+1}</span>
                  <span style={{fontSize:"13px",color: isNew?"#ff2060":"#ff2060cc",letterSpacing:"2px",fontWeight: isNew?"bold":"normal"}}>
                    {e.name}{isNew ? " ◀" : ""}
                  </span>
                  <span style={{textAlign:"right",fontSize:"13px",color:col,fontWeight:"bold"}}>{e.score}</span>
                  <span style={{textAlign:"center",fontSize:"10px",color:"#ff206066",letterSpacing:"1px"}}>{ZONE_NAMES[e.zone]||"—"}</span>
                  <span style={{textAlign:"center",fontSize:"14px"}}>{DIFF_ICONS[e.difficulty]||"🎓"}</span>
                </div>
              );
            })}
          </div>
        )}

        <div style={{display:"flex",gap:"12px",marginTop:"32px",justifyContent:"center",flexWrap:"wrap"}}>
          <button onClick={onPlay} style={{
            padding:"13px 40px", fontSize:"13px",
            fontFamily:"'Courier New',monospace", letterSpacing:"4px",
            background:"#ff2060", color:"#0d0208",
            border:"none", borderRadius:"2px", cursor:"pointer",
            fontWeight:"bold", boxShadow:"0 0 16px #ff206055",
          }}>▶ PLAY AGAIN</button>
          <button onClick={onBack} style={{
            padding:"13px 28px", fontSize:"13px",
            fontFamily:"'Courier New',monospace", letterSpacing:"4px",
            background:"transparent", color:"#ff206077",
            border:"1px solid #ff206033", borderRadius:"2px", cursor:"pointer",
          }}>◀ TITLE</button>
        </div>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

// ─── Title Screen ─────────────────────────────────────────────────────────────
function TitleScreen({ onStart, onViewScores }) {
  const [musicOn, setMusicOn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { start, fadeOut } = useTitleMusic();

  const handleToggleMusic = () => {
    if (!musicOn) { start(); setMusicOn(true); }
    else { fadeOut(); setMusicOn(false); }
  };

  const handleStart = () => {
    setLeaving(true);
    if (musicOn) fadeOut();
    setTimeout(onStart, 700);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d0208",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
      overflow: "hidden",
      fontFamily: "'Courier New', monospace",
      opacity: leaving ? 0 : 1,
      transition: "opacity 0.6s ease",
    }}>
      <style>{`
        @keyframes titlePulse {
          0%,100%{text-shadow:0 0 20px #ff2060aa,0 0 60px #ff206044;}
          50%{text-shadow:0 0 45px #ff2060ff,0 0 110px #ff206066,0 0 3px #fff;}
        }
        @keyframes subtitleFlicker {
          0%,89%,100%{opacity:0.65;}92%{opacity:0.15;}95%{opacity:0.75;}97%{opacity:0.25;}
        }
        @keyframes gridScroll {
          0%{transform:translateY(0);}100%{transform:translateY(60px);}
        }
        @keyframes zoneIn {
          from{opacity:0;transform:translateX(-16px);}
          to{opacity:1;transform:translateX(0);}
        }
        @keyframes btnPulse {
          0%,100%{box-shadow:0 0 12px #ff206055,inset 0 0 8px #ff206015;}
          50%{box-shadow:0 0 30px #ff2060bb,inset 0 0 14px #ff206030;}
        }
        @keyframes fadeUp {
          from{opacity:0;transform:translateY(28px);}
          to{opacity:1;transform:translateY(0);}
        }
        @keyframes musicDot {
          0%,100%{opacity:1;} 50%{opacity:0.2;}
        }
        .t-title{animation:titlePulse 2.5s ease-in-out infinite;}
        .t-sub{animation:subtitleFlicker 6s infinite;}
        .t-btn{animation:btnPulse 2.2s ease-in-out infinite;}
        .t-fadeup{animation:fadeUp 0.7s ease forwards;}
        .t-zone{opacity:0;animation:zoneIn 0.4s ease forwards;}
        .music-dot{animation:musicDot 0.8s ease-in-out infinite;}
      `}</style>

      {/* Scrolling grid */}
      <div style={{
        position:"absolute",inset:0,overflow:"hidden",opacity:0.1,
        backgroundImage:"linear-gradient(#ff2060 1px,transparent 1px),linear-gradient(90deg,#ff2060 1px,transparent 1px)",
        backgroundSize:"44px 44px",
        animation:"gridScroll 2s linear infinite",
      }}/>

      {/* Center glow */}
      <div style={{
        position:"absolute",top:"50%",left:"50%",
        transform:"translate(-50%,-50%)",
        width:"700px",height:"500px",
        background:"radial-gradient(ellipse, #ff206014 0%, transparent 68%)",
        pointerEvents:"none",
      }}/>

      <div className="t-fadeup" style={{textAlign:"center",position:"relative",zIndex:2,padding:"24px 20px",maxWidth:"560px",width:"100%"}}>

        {/* Zone preview chips */}
        <div style={{display:"flex",gap:"7px",justifyContent:"center",marginBottom:"30px",flexWrap:"wrap"}}>
          {[
            {name:"NORMAL",color:"#6aaa3a"},
            {name:"OFF...",color:"#8a4dbf"},
            {name:"WIZARD",color:"#c9a227"},
            {name:"CYBER",color:"#00ffe1"},
            {name:"V O I D",color:"#ff2060"},
          ].map((z,i)=>(
            <div key={i} className="t-zone" style={{
              animationDelay:`${i*0.09}s`,
              padding:"4px 13px",
              border:`1px solid ${z.color}44`,
              borderRadius:"2px",
              fontSize:"9px",
              color:z.color,
              letterSpacing:"2.5px",
              background:`${z.color}0d`,
            }}>{z.name}</div>
          ))}
        </div>

        {/* Title */}
        <h1 className="t-title" style={{
          fontFamily:"'Georgia',serif",
          fontSize:"clamp(42px,13vw,96px)",
          margin:0,lineHeight:1,
          color:"#ff2060",
          letterSpacing:"5px",
        }}>
          UP AND<br/>ADD 'EM
        </h1>

        <div className="t-sub" style={{
          marginTop:"14px",fontSize:"11px",
          color:"#ff2060aa",letterSpacing:"6px",
        }}>
          A MATH GAME THAT GOES OFF THE RAILS
        </div>

        {/* Stats row */}
        <div style={{
          marginTop:"26px",
          display:"inline-flex",gap:"18px",flexWrap:"wrap",justifyContent:"center",
          padding:"10px 22px",
          border:"1px solid #ff206028",
          background:"#ff20600a",
          borderRadius:"2px",
          fontSize:"10px",color:"#ff206077",letterSpacing:"3px",
        }}>
          <span>5 ZONES</span>
          <span style={{opacity:0.35}}>|</span>
          <span>3 DIFFICULTIES</span>
          <span style={{opacity:0.35}}>|</span>
          <span>∞ MATH</span>
        </div>

        {/* CTA buttons */}
        <div style={{marginTop:"38px",display:"flex",flexDirection:"column",alignItems:"center",gap:"13px"}}>
          <button
            className="t-btn"
            onClick={handleStart}
            disabled={leaving}
            style={{
              padding:"15px 56px",
              fontSize:"17px",
              fontFamily:"'Courier New',monospace",
              letterSpacing:"6px",
              background:leaving?"#330010":"#ff2060",
              color:leaving?"#ff206055":"#0d0208",
              border:"none",borderRadius:"2px",
              cursor:leaving?"default":"pointer",
              fontWeight:"bold",
              transition:"background 0.3s",
            }}
          >{leaving?"LOADING...":"▶  PLAY"}</button>

          <button
            onClick={handleToggleMusic}
            style={{
              padding:"9px 22px",
              fontSize:"10px",
              fontFamily:"'Courier New',monospace",
              letterSpacing:"3px",
              background:"transparent",
              color:musicOn?"#ff2060":"#ff206044",
              border:`1px solid ${musicOn?"#ff206088":"#ff206028"}`,
              borderRadius:"2px",
              cursor:"pointer",
              transition:"all 0.25s",
              display:"flex",alignItems:"center",gap:"8px",
            }}
          >
            {musicOn && <span className="music-dot" style={{width:"6px",height:"6px",borderRadius:"50%",background:"#ff2060",display:"inline-block"}}/>}
            {musicOn?"MUSIC ON":"MUSIC OFF"}
          </button>

          <button
            onClick={onViewScores}
            style={{
              padding:"9px 22px",
              fontSize:"10px",
              fontFamily:"'Courier New',monospace",
              letterSpacing:"3px",
              background:"transparent",
              color:"#ff206044",
              border:"1px solid #ff206022",
              borderRadius:"2px",
              cursor:"pointer",
              transition:"all 0.25s",
            }}
          >
            🏆 HIGH SCORES
          </button>
        </div>

        <div style={{marginTop:"30px",fontSize:"10px",color:"#ff206028",letterSpacing:"2px"}}>
          PRESS PLAY TO BEGIN — MUSIC IS OPTIONAL
        </div>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

const ZONES = [
  {
    id: 1,
    name: "Normal World",
    tagline: "Just math. Totally normal math.",
    bg: "#f5f0e8",
    accent: "#2d5016",
    textColor: "#1a1a1a",
    secondaryText: "#555",
    border: "#c8b89a",
    inputBg: "#fff",
    btnBg: "#2d5016",
    btnText: "#fff",
    font: "'Courier New', monospace",
    titleFont: "'Georgia', serif",
    glitch: false,
    particles: [],
    ops: ["+", "-"],
    range: [1, 12],
    flavor: "A classroom. Everything is fine. Do the math.",
  },
  {
    id: 2,
    name: "Something's Off",
    tagline: "The walls are the wrong color.",
    bg: "#e8f0e0",
    accent: "#5a2d82",
    textColor: "#1a0a2e",
    secondaryText: "#4a3060",
    border: "#9b7fb6",
    inputBg: "#f2ecff",
    btnBg: "#5a2d82",
    btnText: "#fff",
    font: "'Courier New', monospace",
    titleFont: "'Georgia', serif",
    glitch: true,
    particles: ["✦", "◈", "⬡"],
    ops: ["+", "-", "×"],
    range: [2, 15],
    flavor: "The chalk keeps moving on its own. Probably nothing.",
  },
  {
    id: 3,
    name: "Wizard's Tower",
    tagline: "Fractions are just potions ratios.",
    bg: "#1a0a2e",
    accent: "#c9a227",
    textColor: "#f5e6c8",
    secondaryText: "#b89b6a",
    border: "#8b6914",
    inputBg: "#2a1a4e",
    btnBg: "#c9a227",
    btnText: "#1a0a2e",
    font: "'Palatino Linotype', 'Book Antiqua', serif",
    titleFont: "'Palatino Linotype', serif",
    glitch: false,
    particles: ["✦", "★", "⚗", "🜁", "⊕"],
    ops: ["+", "-", "×", "÷"],
    range: [3, 20],
    flavor: "The ancient tomes demand an answer. The candles flicker.",
  },
  {
    id: 4,
    name: "CYBER//GRID",
    tagline: "MATH_MODULE.EXE",
    bg: "#050a0f",
    accent: "#00ffe1",
    textColor: "#00ffe1",
    secondaryText: "#0088aa",
    border: "#004455",
    inputBg: "#001018",
    btnBg: "#00ffe1",
    btnText: "#050a0f",
    font: "'Courier New', monospace",
    titleFont: "'Courier New', monospace",
    glitch: true,
    particles: ["0", "1", "▓", "░", "■"],
    ops: ["+", "-", "×", "÷"],
    range: [5, 25],
    flavor: "BREACH DETECTED. Solve equations to maintain firewall integrity.",
  },
  {
    id: 5,
    name: "VOID ZONE",
    tagline: "numbers are alive and angry",
    bg: "#0a000f",
    accent: "#ff2060",
    textColor: "#ff2060",
    secondaryText: "#8800aa",
    border: "#3a0040",
    inputBg: "#15001a",
    btnBg: "#ff2060",
    btnText: "#0a000f",
    font: "'Courier New', monospace",
    titleFont: "'Courier New', monospace",
    glitch: true,
    particles: ["Ω", "∞", "∂", "∇", "Σ", "π", "∫", "≠"],
    ops: ["+", "-", "×", "÷"],
    range: [7, 40],
    flavor: "reality.exe has stopped working. the numbers know you're here.",
  },
];

// ─── Difficulty Config ────────────────────────────────────────────────────────
const DIFFICULTIES = {
  kid: {
    label: "KID",
    icon: "🧸",
    desc: "Small numbers, + and − only",
    rangeMultiplier: 0.5,       // halves the zone range ceiling
    opsFilter: (ops) => ops.filter(o => o === "+" || o === "-"),
    minFloor: 1,
    multMax: 6,
    divMax: 5,
  },
  normal: {
    label: "NORMAL",
    icon: "🎓",
    desc: "Standard numbers, all ops",
    rangeMultiplier: 1,
    opsFilter: (ops) => ops,
    minFloor: 1,
    multMax: 12,
    divMax: 9,
  },
  hard: {
    label: "HARD",
    icon: "💀",
    desc: "Big numbers, all ops, no mercy",
    rangeMultiplier: 1.8,
    opsFilter: (ops) => ops,
    minFloor: 5,
    multMax: 20,
    divMax: 12,
  },
};
// ─────────────────────────────────────────────────────────────────────────────

function generateQuestion(zone, difficulty = "normal") {
  const diff = DIFFICULTIES[difficulty];
  const availableOps = diff.opsFilter(zone.ops);
  // Fallback: if filter leaves nothing (e.g. kid mode on zone that only has × ÷), use +
  const ops = availableOps.length > 0 ? availableOps : ["+"];
  const op = ops[Math.floor(Math.random() * ops.length)];

  const [baseMin, baseMax] = zone.range;
  const scaledMax = Math.max(
    diff.minFloor + 2,
    Math.round(baseMax * diff.rangeMultiplier)
  );
  const scaledMin = Math.max(diff.minFloor, baseMin);

  let a = Math.floor(Math.random() * (scaledMax - scaledMin + 1)) + scaledMin;
  let b = Math.floor(Math.random() * (scaledMax - scaledMin + 1)) + scaledMin;
  let answer;

  if (op === "+") {
    answer = a + b;
  } else if (op === "-") {
    if (a < b) [a, b] = [b, a];
    answer = a - b;
  } else if (op === "×") {
    a = Math.floor(Math.random() * diff.multMax) + 1;
    b = Math.floor(Math.random() * diff.multMax) + 1;
    answer = a * b;
  } else if (op === "÷") {
    b = Math.floor(Math.random() * diff.divMax) + 2;
    answer = Math.floor(Math.random() * 10) + 1;
    a = b * answer;
  }

  return { a, b, op, answer: String(answer) };
}

function FloatingParticle({ symbol, zone }) {
  const style = {
    position: "absolute",
    left: `${Math.random() * 90 + 5}%`,
    top: `${Math.random() * 90 + 5}%`,
    fontSize: `${Math.random() * 14 + 10}px`,
    color: zone.accent,
    opacity: Math.random() * 0.4 + 0.1,
    pointerEvents: "none",
    animation: `floatDrift ${Math.random() * 6 + 4}s ease-in-out infinite`,
    animationDelay: `${Math.random() * 4}s`,
  };
  return <span style={style}>{symbol}</span>;
}

export default function UpAndAddEm() {
  const [screen, setScreen] = useState("title"); // "title" | "name" | "game" | "scores"
  const [playerName, setPlayerName] = useState("");
  const [lastEntry, setLastEntry] = useState(null);
  const [highScores, setHighScores] = useState([]);
  const { load: loadScores, save: saveScore, getRank } = useHighScores();
  const [zoneIndex, setZoneIndex] = useState(0);
  const [difficulty, setDifficulty] = useState("normal");
  const [question, setQuestion] = useState(null);
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'
  const [shake, setShake] = useState(false);
  const [particles, setParticles] = useState([]);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [showZoneUnlock, setShowZoneUnlock] = useState(false);
  const [showStreakBanner, setShowStreakBanner] = useState(false);
  const inputRef = useRef(null);
  const { playCorrect, playWrong, playZoneUnlock, playStreakSound, speakAddEmUp } = useSoundEngine();

  const zone = ZONES[zoneIndex];
  const QUESTIONS_PER_ZONE = 5;

  useEffect(() => {
    const q = generateQuestion(ZONES[zoneIndex], difficulty);
    setQuestion(q);
    setInput("");
    // Generate particles
    if (ZONES[zoneIndex].particles.length > 0) {
      const p = Array.from({ length: 12 }, (_, i) => ({
        id: i,
        symbol: ZONES[zoneIndex].particles[Math.floor(Math.random() * ZONES[zoneIndex].particles.length)],
      }));
      setParticles(p);
    } else {
      setParticles([]);
    }
  }, [zoneIndex, difficulty]);

  const handleSubmit = () => {
    if (!input.trim() || !question) return;
    const isCorrect = input.trim() === question.answer;
    if (isCorrect) {
      const newStreak = streak + 1;
      const newScore = score + 10 + streak * 2;
      const newTotal = totalAnswered + 1;

      // Fire streak 5 voice + sound BEFORE state update
      if (newStreak === 5) {
        playStreakSound();
        setTimeout(() => speakAddEmUp(), 350);
        setShowStreakBanner(true);
        setTimeout(() => setShowStreakBanner(false), 2200);
      } else {
        playCorrect(zoneIndex);
      }

      setFeedback("correct");
      setScore(newScore);
      setStreak(newStreak);
      setTotalAnswered(newTotal);

      // Check for zone unlock
      if (newTotal > 0 && newTotal % QUESTIONS_PER_ZONE === 0) {
        if (zoneIndex < ZONES.length - 1) {
          setTimeout(() => {
            playZoneUnlock(zoneIndex + 1);
            setShowZoneUnlock(true);
          }, 600);
        } else {
          // Completed final zone — game over
          setTimeout(() => endGame(newScore, zoneIndex), 800);
        }
      } else {
        setTimeout(() => {
          const next = generateQuestion(zone, difficulty);
          setQuestion(next);
          setInput("");
          setFeedback(null);
          inputRef.current?.focus();
        }, 700);
      }
    } else {
      playWrong();
      setFeedback("wrong");
      setStreak(0);
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setTimeout(() => {
        setFeedback(null);
        setInput("");
        inputRef.current?.focus();
      }, 900);
    }
  };

  const handleZoneUnlock = () => {
    setShowZoneUnlock(false);
    setFeedback(null);
    setInput("");
    setZoneIndex((z) => Math.min(z + 1, ZONES.length - 1));
  };

  const endGame = (finalScore, finalZone) => {
    const entry = { name: playerName, score: finalScore, zone: finalZone + 1, difficulty, date: new Date().toLocaleDateString() };
    const updated = saveScore(playerName, finalScore, finalZone + 1, difficulty);
    setLastEntry(entry);
    setHighScores(updated);
    setTimeout(() => setScreen("scores"), 400);
  };

  const resetGame = () => {
    setZoneIndex(0);
    setScore(0);
    setStreak(0);
    setTotalAnswered(0);
    setFeedback(null);
    setInput("");
    setParticles([]);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSubmit();
  };

  if (screen === "title") return (
    <TitleScreen
      onStart={() => setScreen("name")}
      onViewScores={() => { setHighScores(loadScores()); setLastEntry(null); setScreen("scores"); }}
    />
  );
  if (screen === "name") return (
    <NameEntry onConfirm={(name) => { setPlayerName(name); resetGame(); setScreen("game"); }} />
  );
  if (screen === "scores") return (
    <HighScoreScreen
      scores={highScores}
      lastEntry={lastEntry}
      onBack={() => setScreen("title")}
      onPlay={() => { resetGame(); setScreen("name"); }}
    />
  );
  if (!question) return null;

  const progressInZone = totalAnswered % QUESTIONS_PER_ZONE;
  const progressPct = (progressInZone / QUESTIONS_PER_ZONE) * 100;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: zone.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: zone.font,
        color: zone.textColor,
        position: "relative",
        overflow: "hidden",
        transition: "all 0.8s ease",
        padding: "20px",
      }}
    >
      <style>{`
        @keyframes floatDrift {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
        @keyframes glitchText {
          0%, 95%, 100% { text-shadow: none; transform: none; }
          96% { text-shadow: 2px 0 #ff2060, -2px 0 #00ffe1; transform: skewX(1deg); }
          98% { text-shadow: -2px 0 #ff2060, 2px 0 #00ffe1; transform: skewX(-1deg); }
        }
        @keyframes pulseIn {
          0% { transform: scale(0.8); opacity: 0; }
          60% { transform: scale(1.1); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes scanline {
          0% { top: -10%; }
          100% { top: 110%; }
        }
        @keyframes streakBanner {
          0% { transform: translateY(-60px) scale(0.8); opacity: 0; }
          15% { transform: translateY(0px) scale(1.08); opacity: 1; }
          80% { transform: translateY(0px) scale(1); opacity: 1; }
          100% { transform: translateY(-40px) scale(0.9); opacity: 0; }
        }
        .streak-banner {
          animation: streakBanner 2.2s ease forwards;
        }
        @keyframes correctFlash {
          0% { background: rgba(0,255,100,0.3); }
          100% { background: transparent; }
        }
        .glitch-title {
          animation: glitchText 4s infinite;
        }
        .shake-anim {
          animation: shake 0.5s ease;
        }
        .pulse-in {
          animation: pulseIn 0.4s ease forwards;
        }
        .correct-flash {
          animation: correctFlash 0.7s ease forwards;
        }
      `}</style>

      {/* Floating particles */}
      {particles.map((p) => (
        <FloatingParticle key={p.id} symbol={p.symbol} zone={zone} />
      ))}

      {/* Scanline effect for cyberpunk zones */}
      {zoneIndex >= 3 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            height: "2px",
            background: `linear-gradient(to right, transparent, ${zone.accent}44, transparent)`,
            animation: "scanline 3s linear infinite",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Streak 5 Banner */}
      {showStreakBanner && (
        <div
          className="streak-banner"
          style={{
            position: "fixed",
            top: "18%",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 200,
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          <div style={{
            background: zone.accent,
            color: zone.bg,
            fontFamily: zone.titleFont,
            fontSize: "clamp(22px, 6vw, 36px)",
            fontWeight: "bold",
            padding: "14px 36px",
            borderRadius: "4px",
            letterSpacing: "3px",
            boxShadow: `0 0 40px ${zone.accent}88`,
            whiteSpace: "nowrap",
          }}>
            ⚡ ADD 'EM UP! ⚡
          </div>
          <div style={{
            marginTop: "8px",
            color: zone.accent,
            fontSize: "13px",
            letterSpacing: "4px",
            fontFamily: zone.font,
            opacity: 0.9,
          }}>
            5 STREAK
          </div>
        </div>
      )}

      {/* Zone Unlock Overlay */}
      {showZoneUnlock && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.92)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            gap: "24px",
          }}
          className="pulse-in"
        >
          <div style={{ fontSize: "48px" }}>
            {zoneIndex === 0 ? "👁️" : zoneIndex === 1 ? "🧙" : zoneIndex === 2 ? "⚡" : "☠️"}
          </div>
          <div
            style={{
              fontFamily: ZONES[zoneIndex + 1]?.titleFont || zone.titleFont,
              fontSize: "28px",
              color: ZONES[zoneIndex + 1]?.accent || "#fff",
              textAlign: "center",
              maxWidth: "320px",
              lineHeight: 1.3,
            }}
          >
            ZONE {zoneIndex + 2} UNLOCKED
          </div>
          <div
            style={{
              fontSize: "18px",
              color: ZONES[zoneIndex + 1]?.textColor || "#aaa",
              fontFamily: ZONES[zoneIndex + 1]?.font || zone.font,
              textAlign: "center",
              maxWidth: "280px",
              opacity: 0.8,
            }}
          >
            {ZONES[zoneIndex + 1]?.name}
          </div>
          <div
            style={{
              fontSize: "13px",
              color: "#888",
              textAlign: "center",
              maxWidth: "260px",
              fontStyle: "italic",
            }}
          >
            {ZONES[zoneIndex + 1]?.flavor}
          </div>
          <button
            onClick={handleZoneUnlock}
            style={{
              marginTop: "12px",
              padding: "12px 32px",
              background: ZONES[zoneIndex + 1]?.accent || "#fff",
              color: ZONES[zoneIndex + 1]?.bg || "#000",
              border: "none",
              borderRadius: "4px",
              fontSize: "14px",
              fontFamily: ZONES[zoneIndex + 1]?.font || "monospace",
              cursor: "pointer",
              fontWeight: "bold",
              letterSpacing: "2px",
            }}
          >
            ENTER →
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "32px", position: "relative", zIndex: 2 }}>
        {/* Quit button */}
        <button
          onClick={() => endGame(score, zoneIndex)}
          style={{
            position:"absolute", right:0, top:0,
            padding:"4px 10px", fontSize:"9px",
            fontFamily:"'Courier New',monospace", letterSpacing:"2px",
            background:"transparent", color: zone.secondaryText,
            border:`1px solid ${zone.border}`, borderRadius:"2px",
            cursor:"pointer", opacity:0.5,
          }}
          title="End game and save score"
        >✕ QUIT</button>
        <h1
          style={{
            fontFamily: zone.titleFont,
            fontSize: "clamp(24px, 5vw, 40px)",
            margin: 0,
            letterSpacing: zoneIndex >= 3 ? "4px" : "1px",
            color: zone.zoneIndex >= 4 ? zone.accent : zone.textColor,
          }}
          className={zone.glitch ? "glitch-title" : ""}
        >
          UP AND ADD 'EM
        </h1>
        <div
          style={{
            fontSize: "12px",
            color: zone.accent,
            marginTop: "6px",
            letterSpacing: "3px",
            textTransform: "uppercase",
            opacity: 0.8,
          }}
        >
          {zone.name}
        </div>

        {/* Difficulty selector */}
        <div style={{
          display: "flex",
          gap: "6px",
          marginTop: "14px",
          justifyContent: "center",
        }}>
          {Object.entries(DIFFICULTIES).map(([key, diff]) => {
            const isActive = difficulty === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setDifficulty(key);
                  setStreak(0);
                }}
                title={diff.desc}
                style={{
                  padding: "5px 12px",
                  fontSize: "10px",
                  fontFamily: zone.font,
                  letterSpacing: "2px",
                  background: isActive ? zone.accent : "transparent",
                  color: isActive ? zone.bg : zone.secondaryText,
                  border: `1px solid ${isActive ? zone.accent : zone.border}`,
                  borderRadius: zoneIndex >= 3 ? "2px" : "20px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  opacity: isActive ? 1 : 0.55,
                  boxShadow: isActive && zoneIndex >= 3 ? `0 0 8px ${zone.accent}88` : "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span style={{ fontSize: "11px" }}>{diff.icon}</span>
                {diff.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Score / Streak bar */}
      <div
        style={{
          display: "flex",
          gap: "24px",
          marginBottom: "28px",
          fontSize: "13px",
          color: zone.secondaryText,
          letterSpacing: "2px",
          position: "relative",
          zIndex: 2,
        }}
      >
        <span style={{color: zone.accent, opacity:0.7}}>{playerName}</span>
        <span style={{ opacity: 0.4 }}>|</span>
        <span>SCORE <strong style={{ color: zone.accent }}>{score}</strong></span>
        <span style={{ opacity: 0.4 }}>|</span>
        <span>STREAK <strong style={{ color: streak >= 3 ? zone.accent : zone.secondaryText }}>{streak}</strong></span>
      </div>

      {/* Zone progress bar */}
      <div
        style={{
          width: "min(320px, 90vw)",
          height: "4px",
          background: zone.border,
          borderRadius: "2px",
          marginBottom: "32px",
          position: "relative",
          zIndex: 2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progressPct}%`,
            background: zone.accent,
            borderRadius: "2px",
            transition: "width 0.4s ease",
            boxShadow: zoneIndex >= 3 ? `0 0 8px ${zone.accent}` : "none",
          }}
        />
      </div>

      {/* Main card */}
      <div
        style={{
          width: "min(360px, 92vw)",
          background: zone.inputBg,
          border: `1px solid ${zone.border}`,
          borderRadius: zoneIndex >= 3 ? "2px" : "8px",
          padding: "36px 32px",
          position: "relative",
          zIndex: 2,
          boxShadow: zoneIndex >= 3 ? `0 0 30px ${zone.accent}22, inset 0 0 20px rgba(0,0,0,0.3)` : "0 4px 20px rgba(0,0,0,0.1)",
        }}
        className={feedback === "correct" ? "correct-flash" : ""}
      >
        {/* Flavor text */}
        <div
          style={{
            fontSize: "11px",
            color: zone.secondaryText,
            opacity: 0.6,
            marginBottom: "24px",
            fontStyle: zoneIndex === 0 ? "normal" : "italic",
            letterSpacing: "1px",
            minHeight: "16px",
          }}
        >
          {zone.flavor}
        </div>

        {/* Question */}
        <div
          style={{
            fontSize: "clamp(36px, 10vw, 56px)",
            textAlign: "center",
            marginBottom: "32px",
            letterSpacing: zoneIndex >= 3 ? "4px" : "2px",
            color: zone.textColor,
            fontFamily: zone.font,
            lineHeight: 1,
          }}
          className={shake ? "shake-anim" : ""}
        >
          {question.a} {question.op} {question.b} = ?
        </div>

        {/* Input */}
        <div style={{ display: "flex", gap: "12px", alignItems: "stretch" }}>
          <input
            ref={inputRef}
            type="number"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            placeholder={zoneIndex >= 3 ? ">>_" : "answer"}
            style={{
              flex: 1,
              padding: "12px 16px",
              fontSize: "20px",
              fontFamily: zone.font,
              background: zone.bg,
              color: zone.textColor,
              border: `1px solid ${
                feedback === "correct" ? "#00cc66" : feedback === "wrong" ? "#ff4444" : zone.border
              }`,
              borderRadius: zoneIndex >= 3 ? "2px" : "6px",
              outline: "none",
              textAlign: "center",
              transition: "border-color 0.2s",
              boxShadow: feedback === "correct" ? "0 0 8px #00cc6644" : feedback === "wrong" ? "0 0 8px #ff444444" : "none",
            }}
          />
          <button
            onClick={handleSubmit}
            style={{
              padding: "12px 20px",
              background: feedback === "correct" ? "#00cc66" : feedback === "wrong" ? "#ff4444" : zone.btnBg,
              color: feedback ? "#fff" : zone.btnText,
              border: "none",
              borderRadius: zoneIndex >= 3 ? "2px" : "6px",
              fontSize: "18px",
              cursor: "pointer",
              fontFamily: zone.font,
              transition: "background 0.2s",
              letterSpacing: "1px",
              minWidth: "56px",
            }}
          >
            {feedback === "correct" ? "✓" : feedback === "wrong" ? "✗" : zoneIndex >= 3 ? "►" : "→"}
          </button>
        </div>

        {/* Feedback message */}
        <div
          style={{
            marginTop: "16px",
            minHeight: "20px",
            fontSize: "12px",
            textAlign: "center",
            color: feedback === "correct" ? "#00cc66" : feedback === "wrong" ? "#ff6666" : "transparent",
            letterSpacing: "2px",
            fontFamily: zone.font,
          }}
        >
          {feedback === "correct"
            ? streak >= 3
              ? `⚡ STREAK x${streak} — +${10 + streak * 2} PTS`
              : "CORRECT"
            : feedback === "wrong"
            ? `WRONG — ANSWER WAS ${question.answer}`
            : "."}
        </div>
      </div>

      {/* Zone indicators */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          marginTop: "28px",
          position: "relative",
          zIndex: 2,
        }}
      >
        {ZONES.map((z, i) => (
          <div
            key={z.id}
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: i <= zoneIndex ? zone.accent : zone.border,
              opacity: i === zoneIndex ? 1 : i < zoneIndex ? 0.6 : 0.2,
              transition: "all 0.4s",
              boxShadow: i === zoneIndex && zoneIndex >= 3 ? `0 0 6px ${zone.accent}` : "none",
            }}
          />
        ))}
      </div>

      <div
        style={{
          marginTop: "12px",
          fontSize: "10px",
          color: zone.secondaryText,
          opacity: 0.4,
          letterSpacing: "2px",
        }}
      >
        {QUESTIONS_PER_ZONE - progressInZone} TO NEXT ZONE
      </div>
    </div>
  );
}
