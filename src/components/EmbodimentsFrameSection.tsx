import { useState } from "react"
import { BACKBONE_SPECS, EMBODIMENT_SUITES } from "@/data/solverData"

export function EmbodimentsFrameSection() {
  const [embId, setEmbId] = useState<string>(EMBODIMENT_SUITES[0].id)
  const [taskIdx, setTaskIdx] = useState<number>(0)

  const suite = EMBODIMENT_SUITES.find((e) => e.id === embId) ?? EMBODIMENT_SUITES[0]
  const task = suite.tasks[taskIdx] ?? suite.tasks[0]

  return (
    <section id="embodiments" className="sec band">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Cross-embodiment transfer</p>
        <h2 className="hx rv">
          Evaluation across 7-DoF,{" "}
          <br />
          12-DoF, and 14-DoF rigs
        </h2>
        <p className="lede rv mt-7 sm:mt-9">
          Standardized proprioception and active-DoF velocity masking transfer without threshold
          retuning across{" "}
          <b>7-DoF tabletop arms, 12-DoF unseen kitchens, and 14-DoF bimanual rigs</b> in{" "}
          <span translate="no">MuJoCo</span> and <span translate="no">SAPIEN 3.0</span>.
        </p>
      </div>

      {/* Single Clean Gallery Stage */}
      <div className="wrap mt-12 sm:mt-16">
        <div className="rv flex flex-col gap-6 rounded-[28px] bg-[var(--page)] p-5 shadow-[0_0_0_1px_var(--hair)] sm:rounded-[32px] sm:p-8 lg:p-10">
          {/* Embodiment Switcher + Scene/Rig Selector */}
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

            <div
              className="flex flex-wrap justify-center gap-1.5"
              role="group"
              aria-label="Choose evaluated scene or camera rig"
            >
              {suite.tasks.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={idx === taskIdx}
                  onClick={() => setTaskIdx(idx)}
                  className="min-h-[38px] rounded-full border-0 px-3.5 text-[12.5px] font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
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
              <h3 className="m-0 font-[family-name:var(--display)] text-[17px] font-semibold text-[var(--ink)] sm:text-[19px]">
                {suite.name}
              </h3>
              <span className="font-mono text-[12px] text-[var(--ink2)]">
                {suite.engine}, {suite.horizon}
              </span>
            </div>

            {task.wideSrc ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <figure className="m-0 flex flex-col gap-2 lg:col-span-5">
                  <div className="overflow-hidden rounded-[18px] bg-[var(--band)]">
                    <img
                      src={task.wideSrc}
                      alt={`${task.label} wide SAPIEN 3.0 arena`}
                      width={task.wideWidth}
                      height={task.wideHeight}
                      loading="lazy"
                      className="aspect-[4/3] h-auto w-full object-cover"
                    />
                  </div>
                  <figcaption className="text-left text-[12px] text-[var(--ink2)]">
                    Wide front-high arena (640×480)
                  </figcaption>
                </figure>

                <div className="grid grid-cols-2 gap-3 lg:col-span-7">
                  {task.cameras.map((cam) => (
                    <figure key={cam.label} className="m-0 flex flex-col gap-1.5">
                      <div className="overflow-hidden rounded-[14px] bg-[var(--band)]">
                        <img
                          src={cam.src}
                          alt={`${task.label} ${cam.label}`}
                          width={cam.width}
                          height={cam.height}
                          loading="lazy"
                          className="aspect-[4/3] h-auto w-full object-cover"
                        />
                      </div>
                      <figcaption className="text-left text-[12px] text-[var(--ink2)]">
                        {cam.label} (320×240)
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            ) : (
              <div
                className={
                  task.cameras.length === 3
                    ? "grid grid-cols-1 gap-4 sm:grid-cols-3"
                    : "grid grid-cols-1 gap-4 sm:grid-cols-2"
                }
              >
                {task.cameras.map((cam) => (
                  <figure key={cam.label} className="m-0 flex flex-col gap-2">
                    <div className="overflow-hidden rounded-[18px] bg-[var(--band)]">
                      <img
                        src={cam.src}
                        alt={`${task.label} ${cam.label}`}
                        width={cam.width}
                        height={cam.height}
                        loading="lazy"
                        className="aspect-square h-auto w-full object-cover"
                      />
                    </div>
                    <figcaption className="text-left text-[12.5px] text-[var(--ink2)]">
                      {cam.label}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            <p className="m-0 border-t border-[var(--fill)] pt-3.5 text-left text-[14px] leading-[1.55] text-[var(--ink2)]">
              <strong className="font-medium text-[var(--ink)]">{task.captionLabel}:</strong>{" "}
              {task.captionLabel === "Task instruction"
                ? `“${task.instruction}”`
                : task.instruction}
            </p>
          </div>
        </div>
      </div>

      {/* Hairline 3-Backbone Architecture Strip */}
      <div className="wrap-mid rv mt-14 sm:mt-16">
        <p className="mx-auto mb-8 max-w-[54ch] text-center text-[16px] leading-[1.5] text-[var(--ink2)] sm:text-[18px]">
          All three backbones freeze the BF16 vision-language backbone and deploy a single FP32
          Action-Expert LoRA at <strong className="font-medium text-[var(--ink)]">1.0× base inference latency</strong>.
        </p>

        <div className="grid grid-cols-1 divide-y divide-[var(--hair)] border-y border-[var(--hair)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {BACKBONE_SPECS.map((spec) => (
            <div key={spec.backbone} className="flex flex-col gap-2 py-5 md:px-6 md:first:pl-0 md:last:pr-0">
              <div className="flex items-baseline justify-between gap-3">
                <span
                  translate="no"
                  className="font-[family-name:var(--display)] text-[19px] font-semibold tracking-[-0.012em] text-[var(--ink)]"
                >
                  {spec.backbone}
                </span>
                <span className="tabular-nums font-mono text-[13px] font-semibold text-[var(--blue)]">
                  {spec.scale}
                </span>
              </div>
              <p className="m-0 text-[13.5px] leading-[1.5] text-[var(--ink2)]">
                {spec.vlmFrozen}. {spec.expertLora}.
              </p>
              <p className="m-0 font-mono text-[12px] text-[var(--ink2)]">
                {spec.embodiment}, {spec.horizon}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
