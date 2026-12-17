import { memo, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Gauge } from "lucide-react";
import { sfx } from "@/game/audio";
import type { GameHandle } from "@/game/engine";
import {
  DEFAULT_CAREER,
  DEFAULT_SETTINGS,
  MODES,
  SAVE_KEY,
  WEAPONS,
  modeById,
  rankFor,
  type Career,
  type ModeId,
  type ScreenId,
  type Settings,
  type WeaponId,
} from "@/game/types";

const HudLayer = memo(function HudLayer({
  hudRef,
}: {
  hudRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div ref={hudRef} className="pz-hud is-off">
      <div className="pz-hud-tl">
        <div className="pz-mode-title">
          <MarkIcon />
          <span data-hud="badge">PINE CROSSING</span>
        </div>
        <div className="pz-mode-sub" data-hud="wave">
          SOLO / 00:00 / Esc Menu
        </div>
        <div className="pz-fps" data-hud="fps" hidden />
      </div>
      <div className="pz-hud-tc">
        <canvas className="pz-compass" data-hud="compass" width={640} height={42} />
        <div className="pz-target is-off" data-hud="target">
          <strong data-hud="tname">TARGET</strong>
          <div className="pz-track">
            <i data-hud="thp" />
          </div>
          <div className="pz-track po">
            <i data-hud="tpo" />
          </div>
        </div>
      </div>
      <div className="pz-hud-tr">
        <div className="pz-map-frame">
          <canvas className="pz-map" data-hud="map" width={180} height={172} />
          <div className="pz-map-stats">
            <span data-hud="timer">0:00</span>
            <span>
              <PeopleIcon /> <b data-hud="alive">1</b>
            </span>
            <span>
              KO <b data-hud="kills">0</b>
            </span>
          </div>
        </div>
      </div>
      <div className="pz-hud-bl">
        <div className="pz-feed" data-hud="feed" />
        <div className="pz-vitals">
          <div className="pz-vital">
            <ShieldIcon />
            <b data-hud="ponum">0</b>
            <div className="pz-vline po">
              <i data-hud="po" />
            </div>
          </div>
          <div className="pz-vital">
            <PlusIcon />
            <b data-hud="hpnum">100</b>
            <div className="pz-vline hp">
              <i data-hud="hp" />
            </div>
          </div>
        </div>
      </div>
      <div className="pz-hud-br">
        <div className="pz-hotbar">
          <div className="pz-slot is-on" data-slot="katana">
            <BladeIcon />
            <kbd>1</kbd>
          </div>
          <div className="pz-slot" data-slot="odachi">
            <BladeIcon heavy />
            <kbd>2</kbd>
          </div>
          <div className="pz-slot" data-slot="twin">
            <TwinIcon />
            <kbd>3</kbd>
          </div>
          <div className="pz-slot" data-ability="parry">
            <i data-hud="parryfill" />
            <ParryIcon />
            <kbd>Space</kbd>
          </div>
          <div className="pz-slot" data-ability="dash">
            <i data-hud="dashfill" />
            <DashIcon />
            <kbd>Shift</kbd>
          </div>
        </div>
      </div>
      <div className="pz-callout" data-hud="callout" />
      <div className="pz-reticle" />
      <svg className="pz-hitind" data-hud="hitind" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M14 62 A36 36 0 0 1 86 62" />
      </svg>
      <div className="pz-floats" data-hud="floats" />
      <div className="pz-names" data-hud="names" />
      <div className="pz-lockdot is-off" data-hud="lockdot" />
    </div>
  );
});

function MarkIcon() {
  return (
    <svg className="pz-mark" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M3 24 L13 6 H19 L9 24 Z" />
      <path d="M14 24 L22 8 H28 L20 24 Z" />
    </svg>
  );
}

function BladeIcon({ heavy = false }: { heavy?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d={heavy ? "M16 2 C18 8 19 16 18 24 L16 28 L14 24 C13 16 14 8 16 2 Z" : "M16 1 C17.4 8 17.2 18 16.4 26 L16 30 L15.2 26 C14.2 18 14.6 8 16 1 Z"} />
      <path d="M8 24 H24" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 24 V29" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function TwinIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M11 3 C12.2 8 12.4 16 11.6 22 L11 26 L10.2 22 C9.4 16 9.8 8 11 3 Z M21 5 C22.2 10 22.4 18 21.6 23 L21 27 L20.2 23 C19.4 18 19.8 10 21 5 Z" />
    </svg>
  );
}

function ParryIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M6 20 A12 12 0 0 1 26 20" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M16 8 V18" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function DashIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M6 16 H22 M16 9 L24 16 L16 23" fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg className="pz-vital-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2 L20 6 V12 C20 17 16 20.5 12 22 C8 20.5 4 17 4 12 V6 Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="pz-vital-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 4 H13 V11 H20 V13 H13 V20 H11 V13 H4 V11 H11 Z" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg className="pz-people" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19c.6-3 2.6-4.5 5.5-4.5S14 16 14.5 19" />
      <circle cx="16" cy="9" r="2.2" />
      <path d="M15 14.6c2.2.3 3.6 1.5 4.2 4" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg className="pz-play-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4.5 L19 12 L7 19.5 Z" />
    </svg>
  );
}

export function ParryApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<GameHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<ScreenId>("lobby");
  const [mode, setMode] = useState<ModeId>("duel");
  const [weapon, setWeapon] = useState<WeaponId>("katana");
  const [phase, setPhase] = useState<"lobby" | "fight" | "results">("lobby");
  const [result, setResult] = useState<"win" | "lose" | null>(null);
  const [paused, setPaused] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [career, setCareer] = useState<Career>(DEFAULT_CAREER);
  const [touchOn, setTouchOn] = useState(false);
  const [thumbs, setThumbs] = useState<Partial<Record<ModeId, string>>>({});
  const settingsRef = useRef(settings);
  const modeRef = useRef(mode);
  const weaponRef = useRef(weapon);
  const phaseRef = useRef(phase);
  const screenRef = useRef(screen);
  settingsRef.current = settings;
  modeRef.current = mode;
  weaponRef.current = weapon;
  phaseRef.current = phase;
  screenRef.current = screen;
  const knobRef = useRef<HTMLDivElement>(null);
  const modeRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as {
        settings?: Settings;
        career?: Career;
        weapon?: WeaponId;
        mode?: ModeId;
      };
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      if (data.career) setCareer({ ...DEFAULT_CAREER, ...data.career });
      if (data.weapon) setWeapon(data.weapon);
      if (data.mode) setMode(data.mode);
    } catch {
      /* keep defaults */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ settings, career, weapon, mode }));
  }, [settings, career, weapon, mode]);

  useEffect(() => {
    const sync = () => {
      const pref = settingsRef.current.touch;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      setTouchOn(pref === "on" || (pref !== "off" && (coarse || window.innerWidth < 800)));
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [settings.touch]);

  useEffect(() => {
    let cancelled = false;
    let handle: GameHandle | null = null;
    void import("@/game/engine").then(({ mountGame }) => {
      if (cancelled || !canvasRef.current || !hudRef.current) return;
      handle = mountGame({
        canvas: canvasRef.current,
        hud: hudRef.current,
        getSettings: () => settingsRef.current,
        onEvent: (event) => {
          if (event.type === "elim") {
            setCareer((c) => {
              const streak = c.streak + 1;
              return {
                ...c,
                eliminations: c.eliminations + 1,
                streak,
                bestStreak: Math.max(c.bestStreak, streak),
              };
            });
          } else if (event.type === "parry") {
            setCareer((c) => ({ ...c, perfectParries: c.perfectParries + 1 }));
          } else if (event.type === "win") {
            setCareer((c) => ({ ...c, wins: c.wins + 1 }));
          } else if (event.type === "lose") {
            setCareer((c) => ({ ...c, streak: 0 }));
          }
        },
        onPhase: (next, res) => {
          setPhase(next);
          setResult(res);
          if (next !== "fight") setPaused(false);
        },
        onThumbs: (shots) => setThumbs(shots),
      });
      gameRef.current = handle;
      handle.preview(modeRef.current);
      handle.setWeapon(weaponRef.current);
      setReady(true);
    });
    return () => {
      cancelled = true;
      handle?.dispose();
      gameRef.current = null;
    };
  }, []);

  function play() {
    sfx().unlock();
    sfx().click();
    setPaused(false);
    setResult(null);
    setPhase("fight");
    setScreen("lobby");
    gameRef.current?.start(modeRef.current, weaponRef.current);
  }

  function quit() {
    sfx().click();
    setPaused(false);
    setResult(null);
    setPhase("lobby");
    gameRef.current?.quit();
  }

  function rematch() {
    sfx().click();
    setPaused(false);
    setResult(null);
    setPhase("fight");
    gameRef.current?.rematch();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" && phaseRef.current !== "fight") {
        if (phaseRef.current === "results") rematch();
        else if (screenRef.current === "lobby") play();
      }
      if (e.code === "Escape") {
        if (phaseRef.current === "fight") {
          setPaused((p) => {
            const next = !p;
            gameRef.current?.setPaused(next);
            return next;
          });
        } else if (phaseRef.current === "results") quit();
        else if (screenRef.current !== "lobby") setScreen("lobby");
      }
      if (phaseRef.current === "lobby" && screenRef.current === "lobby") {
        const next =
          e.code === "Digit1" ? "katana" : e.code === "Digit2" ? "odachi" : e.code === "Digit3" ? "twin" : null;
        if (next) {
          setWeapon(next);
          gameRef.current?.setWeapon(next);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function pickMode(id: ModeId) {
    setMode(id);
    gameRef.current?.preview(id);
    sfx().unlock();
    sfx().click();
  }

  function pickWeapon(id: WeaponId) {
    setWeapon(id);
    gameRef.current?.setWeapon(id);
    sfx().click();
  }

  function patchSettings(partial: Partial<Settings>) {
    setSettings((s) => ({ ...s, ...partial }));
  }

  const active = modeById(mode);
  const showLobby = phase === "lobby";

  return (
    <div className="pz-root">
      <canvas ref={canvasRef} className="pz-canvas" aria-label="Parry Zero arena" />
      <HudLayer hudRef={hudRef} />
      {showLobby && (
        <div className="pz-ui">
          <header className="pz-nav">
            <h1 className="pz-logo">
              <MarkIcon />
              PARRY <span>//</span> ZERO
            </h1>
            <nav className="pz-tabs" aria-label="Sections">
              {(
                [
                  ["lobby", "LOBBY"],
                  ["career", "CAREER"],
                  ["controls", "CONTROLS"],
                  ["settings", "SETTINGS"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={screen === id ? "pz-tab is-on" : "pz-tab"}
                  onClick={() => {
                    setScreen(id);
                    sfx().click();
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="pz-utils">
              <button
                type="button"
                className={settings.muted ? "pz-sound is-off" : "pz-sound"}
                aria-label={settings.muted ? "Unmute" : "Mute"}
                onClick={() => {
                  sfx().unlock();
                  patchSettings({ muted: !settings.muted });
                }}
              >
                <span>Sound</span>
                <b>{settings.muted ? "Off" : "On"}</b>
              </button>
              <button
                type="button"
                className={settings.performance ? "pz-pill is-on" : "pz-pill"}
                aria-pressed={settings.performance}
                onClick={() => patchSettings({ performance: !settings.performance })}
              >
                Perf
              </button>
              <button type="button" className="pz-pill" onClick={quit}>
                Quit
              </button>
            </div>
          </header>

          {screen === "lobby" ? (
            <>
              <div className="pz-stage">
                <div className="pz-hero">
                  <div className="pz-meta-row">
                    <span className="pz-badge">{active.badge}</span>
                    <span className="pz-meta">{active.meta}</span>
                  </div>
                  <h2 className="pz-title">{active.place}</h2>
                  <p className="pz-blurb">{active.blurb}</p>
                  <div className="pz-weapons">
                    {WEAPONS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        className={weapon === w.id ? "pz-chip is-on" : "pz-chip"}
                        onClick={() => pickWeapon(w.id)}
                      >
                        <kbd>{w.key}</kbd>
                        {w.name}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="pz-play" onClick={play}>
                    <PlayIcon />
                    PLAY
                    <span className="pz-kbd">Enter</span>
                  </button>
                </div>
              </div>
              <div className="pz-modes-head">
                <span>GAME MODES</span>
                <div className="pz-arrows">
                  <button
                    type="button"
                    aria-label="Previous modes"
                    onClick={() => modeRowRef.current?.scrollBy({ left: -240, behavior: "smooth" })}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Next modes"
                    onClick={() => modeRowRef.current?.scrollBy({ left: 240, behavior: "smooth" })}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
              <div className="pz-modes" ref={modeRowRef}>
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={mode === m.id ? "pz-card is-on" : "pz-card"}
                    style={thumbs[m.id] ? { backgroundImage: `url(${thumbs[m.id]})` } : undefined}
                    onMouseEnter={() => gameRef.current?.preview(m.id)}
                    onMouseLeave={() => gameRef.current?.preview(mode)}
                    onClick={() => pickMode(m.id)}
                  >
                    <span className="pz-card-name">{m.title}</span>
                    {mode === m.id ? (
                      <span className="pz-check">
                        <Check />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="pz-panel-wrap">
              {screen === "career" && (
                <section className="pz-panel">
                  <h2>CAREER</h2>
                  <div className="pz-rank">{rankFor(career.wins)}</div>
                  <div className="pz-stats">
                    <div className="pz-stat">
                      <span>WINS</span>
                      <strong>{career.wins}</strong>
                    </div>
                    <div className="pz-stat">
                      <span>ELIMINATIONS</span>
                      <strong>{career.eliminations}</strong>
                    </div>
                    <div className="pz-stat">
                      <span>PERFECT PARRIES</span>
                      <strong>{career.perfectParries}</strong>
                    </div>
                    <div className="pz-stat">
                      <span>BEST STREAK</span>
                      <strong>{career.bestStreak}</strong>
                    </div>
                  </div>
                  <p className="pz-note">
                    Rank climbs with wins: Initiate, Adept, Blade, Paragon, Zero. Saved on this device.
                  </p>
                </section>
              )}
              {screen === "controls" && (
                <section className="pz-panel">
                  <h2>CONTROLS</h2>
                  <div className="pz-binds">
                    <div>
                      <h3>DESKTOP</h3>
                      <div className="pz-bind">
                        <span>Move</span>
                        <b>WASD / Arrows</b>
                      </div>
                      <div className="pz-bind">
                        <span>Look</span>
                        <b>Drag mouse</b>
                      </div>
                      <div className="pz-bind">
                        <span>Strike</span>
                        <b>Left click / J</b>
                      </div>
                      <div className="pz-bind">
                        <span>Heavy</span>
                        <b>Right click / F</b>
                      </div>
                      <div className="pz-bind">
                        <span>Parry</span>
                        <b>Space</b>
                      </div>
                      <div className="pz-bind">
                        <span>Dash</span>
                        <b>Shift</b>
                      </div>
                      <div className="pz-bind">
                        <span>Weapons</span>
                        <b>1 2 3</b>
                      </div>
                      <div className="pz-bind">
                        <span>Lock on</span>
                        <b>Tab / Q</b>
                      </div>
                      <div className="pz-bind">
                        <span>Pause</span>
                        <b>Esc</b>
                      </div>
                    </div>
                    <div>
                      <h3>TOUCH</h3>
                      <div className="pz-bind">
                        <span>Move</span>
                        <b>Left stick</b>
                      </div>
                      <div className="pz-bind">
                        <span>Strike</span>
                        <b>STRIKE</b>
                      </div>
                      <div className="pz-bind">
                        <span>Heavy</span>
                        <b>HEAVY</b>
                      </div>
                      <div className="pz-bind">
                        <span>Parry</span>
                        <b>PARRY</b>
                      </div>
                      <div className="pz-bind">
                        <span>Dash</span>
                        <b>DASH</b>
                      </div>
                      <div className="pz-bind">
                        <span>Lock on</span>
                        <b>LOCK</b>
                      </div>
                      <p className="pz-note">
                        Gold or red weapon flash means a strike is coming. Parry inside that window.
                      </p>
                    </div>
                  </div>
                </section>
              )}
              {screen === "settings" && (
                <section className="pz-panel">
                  <h2>SETTINGS</h2>
                  <div className="pz-setting">
                    <div>
                      <strong>Performance mode</strong>
                      <p>Locks a lighter render for a steadier 60fps.</p>
                    </div>
                    <button
                      type="button"
                      className={settings.performance ? "pz-icon-btn is-on" : "pz-icon-btn"}
                      aria-pressed={settings.performance}
                      onClick={() => patchSettings({ performance: !settings.performance })}
                    >
                      <Gauge className="pz-ico" />
                    </button>
                  </div>
                  <label className="pz-setting">
                    <div>
                      <strong>Camera sensitivity</strong>
                      <p>{settings.sensitivity.toFixed(2)}</p>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={2}
                      step={0.05}
                      value={settings.sensitivity}
                      onChange={(e) => patchSettings({ sensitivity: Number(e.target.value) })}
                    />
                  </label>
                  <label className="pz-setting">
                    <div>
                      <strong>Master volume</strong>
                      <p>{settings.muted ? "Muted" : `${Math.round(settings.volume * 100)}%`}</p>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={settings.volume}
                      onChange={(e) => {
                        sfx().unlock();
                        patchSettings({ volume: Number(e.target.value), muted: false });
                      }}
                    />
                  </label>
                  <div className="pz-setting">
                    <div>
                      <strong>FPS overlay</strong>
                      <p>Frame rate and frame time during a match.</p>
                    </div>
                    <div className="pz-seg">
                    <button
                      type="button"
                      className={settings.showFps ? "is-on" : ""}
                      onClick={() => patchSettings({ showFps: !settings.showFps })}
                    >
                      {settings.showFps ? "ON" : "OFF"}
                    </button>
                  </div>
                  </div>
                  <div className="pz-setting">
                    <div>
                      <strong>Touch controls</strong>
                      <p>Auto follows this device. Force them on or off.</p>
                    </div>
                    <div className="pz-seg">
                      {(["auto", "on", "off"] as const).map((id) => (
                        <button
                          key={id}
                          type="button"
                          className={settings.touch === id ? "is-on" : ""}
                          onClick={() => patchSettings({ touch: id })}
                        >
                          {id.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {phase === "fight" && paused && (
        <div className="pz-modal">
          <article>
            <h2>PAUSED</h2>
            <p>The arena holds. Esc resumes.</p>
            <div className="pz-actions-row">
              <button
                type="button"
                className="is-primary"
                onClick={() => {
                  setPaused(false);
                  gameRef.current?.setPaused(false);
                }}
              >
                RESUME
              </button>
              <button type="button" onClick={quit}>
                LOBBY
              </button>
            </div>
          </article>
        </div>
      )}

      {phase === "results" && (
        <div className="pz-modal">
          <article>
            <h2>{result === "win" ? "VICTORY" : "DEFEAT"}</h2>
            <p>
              {result === "win"
                ? "The ring is yours. Streak holds."
                : "Posture failed. The streak resets."}
            </p>
            <div className="pz-actions-row">
              <button type="button" className="is-primary" onClick={rematch}>
                REMATCH
              </button>
              <button type="button" onClick={quit}>
                LOBBY
              </button>
            </div>
          </article>
        </div>
      )}

      {phase === "fight" && !paused && touchOn && (
        <div className="pz-touch">
          <div
            className="pz-stick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.dataset.ox = String(e.clientX);
              e.currentTarget.dataset.oy = String(e.clientY);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const ox = Number(e.currentTarget.dataset.ox || 0);
              const oy = Number(e.currentTarget.dataset.oy || 0);
              const dx = e.clientX - ox;
              const dy = e.clientY - oy;
              const max = 46;
              const mag = Math.hypot(dx, dy) || 1;
              const cl = Math.min(max, mag);
              if (knobRef.current) {
                knobRef.current.style.transform = `translate(${(dx / mag) * cl}px, ${(dy / mag) * cl}px)`;
              }
              const t = gameRef.current?.touch;
              if (t) {
                t.x = Math.max(-1, Math.min(1, dx / max));
                t.y = Math.max(-1, Math.min(1, -dy / max));
              }
            }}
            onPointerUp={(e) => {
              if (knobRef.current) knobRef.current.style.transform = "translate(0px, 0px)";
              const t = gameRef.current?.touch;
              if (t) {
                t.x = 0;
                t.y = 0;
              }
              e.currentTarget.releasePointerCapture(e.pointerId);
            }}
          >
            <div ref={knobRef} className="pz-knob" />
          </div>
          <div className="pz-pad">
            <TouchButton label="DASH" onHold={(v) => holdTouch("dash", v)} />
            <TouchButton label="LOCK" onHold={(v) => holdTouch("lock", v)} />
            <TouchButton label="HEAVY" onHold={(v) => holdTouch("heavy", v)} />
            <TouchButton label="STRIKE" onHold={(v) => holdTouch("strike", v)} />
            <TouchButton label="PARRY" className="is-parry" onHold={(v) => holdTouch("parry", v)} />
          </div>
        </div>
      )}
    </div>
  );

  function holdTouch(key: "strike" | "heavy" | "parry" | "dash" | "lock", down: boolean) {
    const t = gameRef.current?.touch;
    if (!t) return;
    t[key] = down;
    if (down) sfx().unlock();
  }
}

function TouchButton({
  label,
  className,
  onHold,
}: {
  label: string;
  className?: string;
  onHold: (down: boolean) => void;
}) {
  return (
    <button
      type="button"
      className={className}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
    >
      {label}
    </button>
  );
}
