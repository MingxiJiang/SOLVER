import { useState } from "react"
import { BACKBONE_SPECS, EMBODIMENT_SUITES } from "@/data/solverData"

export function EmbodimentsFrameSection() {
  const [embId, setEmbId] = useState<string>(EMBODIMENT_SUITES[0].id)
  const [taskIdx, setTaskIdx] = useState<number>(0)

  const suite = EMBODIMENT_SUITES.find((e) => e.id === embId) ?? EMBODIMENT_SUITES[0]
  const task = suite.tasks[taskIdx] ?? suite.tasks[0]

  return (
    <section id="embodiments" className="sec clip bg-[var(--page)] pt-12 sm:pt-20">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Cross-embodiment transfer</p>
        <h2 className="hx rv">
          Three embodiments.{" "}
          <br />
          One scale-free recipe.
        </h2>
        <p className="lede rv mt-8 sm:mt-10">
          Standardized proprioception and active-DoF velocity masking transfer cleanly across{" "}
          <b>7-DoF tabletop arms, 12-DoF unseen kitchens, and 14-DoF bimanual rigs</b>—spanning{" "}
          <span translate="no">MuJoCo</span> and <span translate="no">SAPIEN 3.0</span>.
        </p>
      </div>

      {/* Cupertino Rounded Outer Bezel Frame (SuperMimic .frame aesthetic) */}
      <div className="mt-14 flex justify-center px-3 sm:mt-20 sm:px-6">
        <div className="rv w-full max-w-[1220px] rounded-[36px] bg-[var(--fill)] p-2.5 sm:rounded-[52px] sm:p-3.5">
          <div className="flex flex-col gap-6 rounded-[28px] bg-[var(--page)] p-5 sm:rounded-[40px] sm:p-8 lg:p-10">
            {/* Segmented Embodiment Switcher + Task Pills */}
            <div className="flex flex-col items-center justify-between gap-4 border-b border-[var(--fill)] pb-5 lg:flex-row">
              <div
                className="sm-seg flex-wrap justify-center rounded-[20px] sm:flex-nowrap sm:rounded-full"
                role="group"
                aria-label="Choose robotic embodiment"
              >
                {EMBODIMENT_SUITES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="sm-seg-btn"
                    aria-pressed={embId === item.id}
                    onClick={() => {
                      setEmbId(item.id)
                      setTaskIdx(0)
                    }}
                  >
                    {item.dof}{" "}
                    {item.id === "franka-7dof"
                      ? "Franka"
                      : item.id === "robocasa-12dof"
                        ? "RoboCasa365"
                        : "RoboTwin 2.0"}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Choose task scene">
                {suite.tasks.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTaskIdx(idx)}
                    className="rounded-full border-0 px-3.5 py-1.5 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
                    style={{
                      backgroundColor: idx === taskIdx ? "var(--ink)" : "var(--band)",
                      color: idx === taskIdx ? "#ffffff" : "var(--ink2)",
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Observation Stage */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-left">
                <p className="m-0 text-[15px] font-semibold text-[var(--ink)] sm:text-[17px]">
                  {suite.name}
                </p>
                <span className="font-mono text-xs text-[var(--ink2)]">
                  {suite.engine} · {suite.horizon}
                </span>
              </div>

              {task.wideSrc ? (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="relative overflow-hidden rounded-[22px] bg-[var(--band)] lg:col-span-5">
                    <img
                      src={task.wideSrc}
                      alt={`${task.label} wide SAPIEN 3.0 arena`}
                      width={task.wideWidth}
                      height={task.wideHeight}
                      loading="lazy"
                      className="aspect-[4/3] h-auto w-full object-cover"
                    />
                    <span className="absolute bottom-3 left-3 rounded-full bg-[rgba(29,29,31,0.78)] px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                      Wide Arena (640×480)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 lg:col-span-7">
                    {task.cameras.map((cam) => (
                      <div
                        key={cam.label}
                        className="relative overflow-hidden rounded-[18px] bg-[var(--band)]"
                      >
                        <img
                          src={cam.src}
                          alt={`${task.label} — ${cam.label}`}
                          width={cam.width}
                          height={cam.height}
                          loading="lazy"
                          className="aspect-[4/3] h-auto w-full object-cover"
                        />
                        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[rgba(29,29,31,0.75)] px-2.5 py-0.5 font-mono text-[10.5px] text-white backdrop-blur-md">
                          {cam.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {task.cameras.map((cam) => (
                    <div
                      key={cam.label}
                      className="relative overflow-hidden rounded-[22px] bg-[var(--band)]"
                    >
                      <img
                        src={cam.src}
                        alt={`${task.label} — ${cam.label}`}
                        width={cam.width}
                        height={cam.height}
                        loading="lazy"
                        className="aspect-square h-auto w-full object-cover"
                      />
                      <span className="absolute bottom-3 left-3 rounded-full bg-[rgba(29,29,31,0.78)] px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                        {cam.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="m-0 text-left text-[14px] text-[var(--ink2)]">
                <strong className="font-medium text-[var(--ink)]">Task prompt:</strong> “
                {task.instruction}”
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Centered Cupertino Split Copy + 3-Backbone Spec Strip */}
      <div className="wrap-mid rv mt-14 sm:mt-20">
        <p className="mx-auto mb-10 max-w-[36ch] text-center text-[19px] leading-[1.4] font-medium text-[var(--ink2)] text-balance sm:text-[22px]">
          One standalone FP32 Action-Expert LoRA spanning a{" "}
          <strong className="font-semibold text-[var(--ink)]">7× parameter range</strong>—from 450M
          SmolVLA to 3.3B π0.5.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BACKBONE_SPECS.map((spec) => (
            <div
              key={spec.backbone}
              className="flex flex-col justify-between gap-3 rounded-[24px] bg-[var(--band)] p-6"
            >
              <div className="flex items-baseline justify-between">
                <span
                  translate="no"
                  className="font-[family-name:var(--display)] text-[22px] font-semibold tracking-[-0.015em] text-[var(--ink)]"
                >
                  {spec.backbone}
                </span>
                <span className="tabular-nums font-mono text-sm font-semibold text-[var(--blue)]">
                  {spec.scale}
                </span>
              </div>
              <p className="m-0 text-[14px] leading-[1.47] text-[var(--ink2)]">
                {spec.vlmFrozen}. {spec.expertLora}.
              </p>
              <div className="flex items-center justify-between border-t border-[var(--hair)] pt-3 font-mono text-[11.5px] text-[var(--ink2)]">
                <span>{spec.horizon}</span>
                <span className="font-semibold text-[var(--ink)]">{spec.inference}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
