"use client";

import { learning, type LearningNode } from "@/data/learning";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Lock,
  Sparkles,
  Unlock,
} from "lucide-react";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MutableRefObject,
} from "react";

/**
 * Interactive "Learn → Ship" Skill Tree:
 * Every milestone stays visible at once as a connected circuit graph,
 * adapting from 2 columns (< 356px card) to 3 columns (>= 356px card) via
 * container queries (mirroring the SIP/DIP pattern in Skills.tsx).
 * A fixed-minimum-height inspector below reveals the selected node's full story
 * and shipped unlocks without bloating vertical page height.
 */

const pad = (n: number) => String(n).padStart(2, "0");

const INITIAL_ACTIVE = (() => {
  const nowIdx = learning.findIndex((n) => n.status === "now");
  return nowIdx >= 0 ? nowIdx : Math.max(0, learning.length - 1);
})();

const UNLOCKED_COUNT = learning.filter((n) => n.status === "done").length;
const TOTAL_TRACKABLE = learning.filter((n) => n.status !== "locked").length;

type RowItem = { node: LearningNode; index: number };

function chunkNodes(cols: number): RowItem[][] {
  const rows: RowItem[][] = [];
  for (let i = 0; i < learning.length; i += cols) {
    rows.push(
      learning.slice(i, i + cols).map((node, offset) => ({
        node,
        index: i + offset,
      })),
    );
  }
  return rows;
}

const ROWS_2 = chunkNodes(2);
const ROWS_3 = chunkNodes(3);

function traceColor(target: LearningNode, active: number, targetIndex: number) {
  if (target.status === "locked") return "var(--line)";
  if (target.status === "now") return "#FFBD2E";
  return targetIndex <= active
    ? "var(--bd-green)"
    : "color-mix(in srgb, var(--bd-green) 42%, var(--line))";
}

function gapLeftExpr(cols: 2 | 3, colIdx: number) {
  if (cols === 2) {
    return "calc((100% - var(--lt-gap)) / 2)";
  }
  return colIdx === 0
    ? "calc((100% - var(--lt-gap) * 2) / 3)"
    : "calc(((100% - var(--lt-gap) * 2) / 3) * 2 + var(--lt-gap))";
}

function edgeCenterExpr(cols: 2 | 3) {
  return cols === 2
    ? "calc((100% - var(--lt-gap)) / 4)"
    : "calc((100% - var(--lt-gap) * 2) / 6)";
}

export default function LearningTree() {
  const [active, setActive] = useState(INITIAL_ACTIVE);
  const refs2 = useRef<(HTMLButtonElement | null)[]>([]);
  const refs3 = useRef<(HTMLButtonElement | null)[]>([]);

  const selected = learning[active];
  const isLocked = selected.status === "locked";
  const hasLinks = selected.unlocks.some((u) => Boolean(u.href));

  const selectIndex = (
    next: number,
    refs?: MutableRefObject<(HTMLButtonElement | null)[]>,
  ) => {
    setActive(next);
    refs?.current[next]?.focus();
  };

  const onTreeKeyDown = (
    e: KeyboardEvent<HTMLDivElement>,
    cols: 2 | 3,
    refs: MutableRefObject<(HTMLButtonElement | null)[]>,
  ) => {
    const n = learning.length;
    let next = active;

    if (e.key === "ArrowRight") next = (active + 1) % n;
    else if (e.key === "ArrowLeft") next = (active - 1 + n) % n;
    else if (e.key === "ArrowDown")
      next = active + cols < n ? active + cols : active;
    else if (e.key === "ArrowUp")
      next = active - cols >= 0 ? active - cols : active;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else return;

    e.preventDefault();
    selectIndex(next, refs);
  };

  const glowColor =
    selected.status === "now"
      ? "#FFBD2E"
      : selected.status === "done"
        ? "var(--bd-green)"
        : "var(--text-3)";

  const renderTreeGrid = (
    cols: 2 | 3,
    rows: RowItem[][],
    refs: MutableRefObject<(HTMLButtonElement | null)[]>,
    className: string,
  ) => {
    const edgeOffset = edgeCenterExpr(cols);

    return (
      <div
        role="tablist"
        aria-label="Learning skill tree milestones"
        onKeyDown={(e) => onTreeKeyDown(e, cols, refs)}
        className={`relative px-3 py-4 @min-[380px]:px-4 [--lt-gap:12px] @min-[380px]:[--lt-gap:16px] ${className}`}
      >
        {rows.map((row, rowIdx) => {
          const hasNextRow = rowIdx < rows.length - 1;
          const nextRowFirst = hasNextRow ? rows[rowIdx + 1][0] : null;
          const busColor = nextRowFirst
            ? traceColor(nextRowFirst.node, active, nextRowFirst.index)
            : "var(--line)";
          const busDashed = nextRowFirst?.node.status === "locked";

          return (
            <div key={rowIdx}>
              <div
                className={`relative grid ${cols === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                style={{ columnGap: "var(--lt-gap)" }}
              >
                {/* Horizontal connector traces strictly inside each column gap */}
                {row.slice(0, -1).map((_, colIdx) => {
                  const target = row[colIdx + 1];
                  const color = traceColor(target.node, active, target.index);
                  const dashed = target.node.status === "locked";
                  const live = target.node.status === "now";

                  return (
                    <div
                      key={`h-${cols}-${rowIdx}-${colIdx}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 z-0 flex -translate-y-1/2 items-center"
                      style={{
                        left: gapLeftExpr(cols, colIdx),
                        width: "var(--lt-gap)",
                      }}
                    >
                      <div
                        className="relative h-0.5 w-full overflow-hidden"
                        style={
                          dashed
                            ? {
                                borderTop: "1.5px dashed var(--text-3)",
                                opacity: target.index === active ? 0.85 : 0.45,
                              }
                            : {
                                background: color,
                                opacity:
                                  target.index <= active || live ? 0.95 : 0.55,
                              }
                        }
                      >
                        {live && (
                          <span
                            className="lt-signal absolute inset-0 block"
                            style={{
                              background:
                                "linear-gradient(90deg, transparent, #FFF6D6, #FFBD2E, transparent)",
                            }}
                          />
                        )}
                      </div>
                      <span
                        className="absolute right-0 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[3px] border-l-[4px] border-y-transparent"
                        style={{
                          borderLeftColor: dashed ? "var(--text-3)" : color,
                          opacity: dashed ? 0.55 : 0.95,
                        }}
                      />
                    </div>
                  );
                })}

                {/* Skill node tiles */}
                {row.map(({ node, index }) => {
                  const on = index === active;
                  const Icon =
                    node.icon ?? (node.status === "locked" ? Lock : Sparkles);
                  const lockedNode = node.status === "locked";
                  const nowNode = node.status === "now";

                  const tileStyle: CSSProperties = on
                    ? { borderColor: "var(--text)" }
                    : nowNode
                      ? {
                          borderColor:
                            "color-mix(in srgb, #FFBD2E 55%, var(--line))",
                        }
                      : { borderColor: "var(--line)" };

                  return (
                    <button
                      key={node.title}
                      ref={(el) => {
                        refs.current[index] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`learning-tab-${cols}-${index}`}
                      aria-selected={on}
                      aria-controls="learning-panel"
                      tabIndex={on ? 0 : -1}
                      title={node.title}
                      onClick={() => selectIndex(index)}
                      className={`group relative z-10 flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--text) @min-[380px]:py-2.5 ${
                        on
                          ? "bg-(--text) text-(--bg) shadow-[0_10px_20px_-14px_color-mix(in_srgb,var(--text)_75%,transparent)]"
                          : lockedNode
                            ? "border-dashed bg-(--bg)/70 text-(--text-2) hover:bg-(--bg-2) hover:text-(--text)"
                            : "bg-(--bg) text-(--text) hover:bg-(--bg-2)"
                      }`}
                      style={tileStyle}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
                            {nowNode && (
                              <span
                                className="absolute inset-0 rounded-full bg-[#FFBD2E] opacity-65 animate-ping"
                                aria-hidden="true"
                              />
                            )}
                            {lockedNode ? (
                              <span
                                className="h-1.5 w-1.5 rounded-full border border-dashed"
                                style={{
                                  borderColor: on
                                    ? "var(--bg)"
                                    : "var(--text-3)",
                                }}
                              />
                            ) : (
                              <span
                                className={`relative h-1.5 w-1.5 rounded-full ${
                                  nowNode
                                    ? "bg-[#FFBD2E]"
                                    : on
                                      ? "bg-[#16C79A] dark:bg-[#006A4E]"
                                      : "bg-(--bd-green)"
                                }`}
                              />
                            )}
                          </span>
                          <span
                            className={`mono truncate text-[9.5px] uppercase tracking-[0.1em] ${
                              on ? "opacity-75" : "text-(--text-2)"
                            }`}
                          >
                            {node.date}
                          </span>
                        </span>

                        <Icon
                          size={12}
                          strokeWidth={1.85}
                          aria-hidden="true"
                          className={`shrink-0 transition-opacity ${
                            on
                              ? "opacity-90"
                              : "opacity-55 group-hover:opacity-90"
                          }`}
                        />
                      </div>

                      <span className="truncate text-[11.5px] font-semibold leading-tight tracking-[-0.01em] @min-[380px]:text-[12px]">
                        {node.shortTitle ?? node.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Inter-row orthogonal PCB bus trace from row end to next row start */}
              {hasNextRow && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none relative h-6 w-full"
                >
                  <span
                    className="absolute top-0 h-[13px] rounded-br-lg"
                    style={{
                      left: "50%",
                      right: edgeOffset,
                      borderRight: `1.5px ${busDashed ? "dashed" : "solid"} ${busColor}`,
                      borderBottom: `1.5px ${busDashed ? "dashed" : "solid"} ${busColor}`,
                    }}
                  />
                  <span
                    className="absolute bottom-0 top-[11.5px] rounded-tl-lg"
                    style={{
                      left: edgeOffset,
                      right: "50%",
                      borderLeft: `1.5px ${busDashed ? "dashed" : "solid"} ${busColor}`,
                      borderTop: `1.5px ${busDashed ? "dashed" : "solid"} ${busColor}`,
                    }}
                  />
                  <span
                    className="absolute bottom-0 h-0 w-0 -translate-x-[2.25px] border-x-[3px] border-t-[4px] border-x-transparent"
                    style={{
                      left: edgeOffset,
                      borderTopColor: busColor,
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-w-0">
      <h3 className="mono mb-3 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase text-(--text-2)">
        <span>Skill tree — learn</span>
        <ArrowRight aria-hidden="true" size={12} />
        <span>ship</span>
      </h3>

      <div
        data-pause=""
        className="@container relative overflow-hidden rounded-[20px] border bg-(--card)"
        style={{ borderColor: "var(--line)" }}
      >
        {/* Subtle dot grid, matching Skills pinout */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--text) 14%, transparent) 1px, transparent 1.3px)",
            backgroundSize: "18px 18px",
            maskImage:
              "radial-gradient(ellipse at 50% 30%, black 25%, transparent 85%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at 50% 30%, black 25%, transparent 85%)",
          }}
        />

        {/* Soft ambient tint keyed to active milestone status */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(55% 42% at 50% 28%, color-mix(in srgb, ${glowColor} 10%, transparent), transparent 72%)`,
          }}
        />

        {/* Header bar */}
        <div
          className="mono relative flex items-center justify-between gap-3 border-b px-4 py-2.5 text-[10px] uppercase tracking-[0.16em] text-(--text-2)"
          style={{ borderColor: "var(--line)" }}
        >
          <span>Progression</span>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Segmented progress indicator */}
            <div
              className="hidden items-center gap-1 @min-[356px]:flex"
              aria-hidden="true"
            >
              {learning.map((n, i) => {
                const isSelected = i === active;
                const bg =
                  n.status === "done"
                    ? "var(--bd-green)"
                    : n.status === "now"
                      ? "#FFBD2E"
                      : "var(--line)";
                return (
                  <span
                    key={n.title}
                    className={`block h-1.5 rounded-full transition-all duration-200 ${
                      isSelected ? "w-4" : "w-1.5 opacity-65"
                    } ${n.status === "now" ? "animate-pulse" : ""}`}
                    style={{ background: bg }}
                  />
                );
              })}
            </div>
            <span className="whitespace-nowrap">
              {UNLOCKED_COUNT}/{TOTAL_TRACKABLE} unlocked
            </span>
          </div>
        </div>

        {/* Narrow card (< 356px): 2-column tree so labels never truncate */}
        {renderTreeGrid(2, ROWS_2, refs2, "@min-[356px]:hidden")}

        {/* Standard / desktop card (>= 356px): 3-column tree */}
        {renderTreeGrid(3, ROWS_3, refs3, "hidden @min-[356px]:block")}

        {/* Selected Node Inspector */}
        <div
          id="learning-panel"
          role="tabpanel"
          tabIndex={0}
          aria-label={`${selected.title} milestone details`}
          className="relative border-t bg-(--bg)/55 px-4 py-4"
          style={{ borderColor: "var(--line)" }}
        >
          <div
            key={active}
            className="lt-in flex min-h-36 flex-col justify-between gap-3"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="mono inline-flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.18em] text-(--text-2)">
                  {selected.status === "now" ? (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FFBD2E] animate-pulse" />
                      Unlocking
                    </>
                  ) : isLocked ? (
                    <>
                      <Lock aria-hidden="true" size={11} />
                      Locked
                    </>
                  ) : (
                    <>
                      <Unlock
                        aria-hidden="true"
                        size={11}
                        className="text-(--bd-green)"
                      />
                      Unlocked
                    </>
                  )}
                </span>

                <span className="mono text-[10px] uppercase tracking-[0.14em] text-(--text-2)">
                  {selected.date} · Node {pad(active + 1)}/{pad(learning.length)}
                </span>
              </div>

              <h4
                className={`mt-2 text-[15px] font-bold leading-snug tracking-[-0.02em] @min-[400px]:text-[16px] ${
                  isLocked ? "text-(--text-2)" : ""
                }`}
              >
                {selected.title}
              </h4>

              <p className="mt-1.5 text-[12.5px] leading-relaxed text-(--text-2)">
                {selected.desc}
              </p>
            </div>

            {/* Shipped / Unlocked output strip */}
            {isLocked ? (
              <div
                className="mono inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-[9.5px] uppercase tracking-[0.14em] text-(--text-2)"
                style={{ borderColor: "var(--line)" }}
              >
                <Lock aria-hidden="true" size={10} />
                Next slot open
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mono mr-1 inline-flex items-center gap-1 text-[9.5px] uppercase tracking-[0.16em] text-(--text-2)">
                  {hasLinks ? "Shipped" : "Unlocked"}
                  <ArrowRight aria-hidden="true" size={10} />
                </span>
                {selected.unlocks.map((u) =>
                  u.href ? (
                    <a
                      key={u.label}
                      href={u.href}
                      className="mono inline-flex items-center gap-1 rounded-full border bg-(--card) px-2.5 py-1 text-[10px] transition-colors hover:border-(--text) hover:bg-(--text) hover:text-(--bg)"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {u.label}
                      <ArrowUpRight aria-hidden="true" size={10} />
                    </a>
                  ) : (
                    <span
                      key={u.label}
                      className="mono inline-flex items-center rounded-full border bg-(--bg-2) px-2.5 py-1 text-[10px]"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {u.label}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer bar with chronological stepper */}
        <div
          className="mono relative flex items-center justify-between gap-3 border-t px-4 py-2 text-[9.5px] uppercase tracking-[0.14em] text-(--text-2)"
          style={{ borderColor: "var(--line)" }}
        >
          <span>Select any node</span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectIndex(Math.max(0, active - 1))}
              disabled={active === 0}
              aria-label="Previous milestone"
              className="grid h-6 w-6 cursor-pointer place-items-center rounded-full border bg-(--bg) text-(--text) transition-colors hover:bg-(--bg-2) disabled:cursor-not-allowed disabled:opacity-35"
              style={{ borderColor: "var(--line)" }}
            >
              <ChevronLeft aria-hidden="true" size={12} />
            </button>
            <span className="w-10 text-center tabular-nums">
              {pad(active + 1)}/{pad(learning.length)}
            </span>
            <button
              type="button"
              onClick={() =>
                selectIndex(Math.min(learning.length - 1, active + 1))
              }
              disabled={active === learning.length - 1}
              aria-label="Next milestone"
              className="grid h-6 w-6 cursor-pointer place-items-center rounded-full border bg-(--bg) text-(--text) transition-colors hover:bg-(--bg-2) disabled:cursor-not-allowed disabled:opacity-35"
              style={{ borderColor: "var(--line)" }}
            >
              <ChevronRight aria-hidden="true" size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
