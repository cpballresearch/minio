// This file is part of MinIO Console Server
// Copyright (c) 2021 MinIO, Inc.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <http://www.gnu.org/licenses/>.

import React, { useState } from "react";
import { Pause, Play } from "lucide-react";
import { IconButton } from "../components/ui/button";
import { cn } from "../components/ui/cn";

// Traces and nodes of the CPB S3 mark. Decoration only: never behind tables or lists.

const Node = ({ x, y }: { x: number; y: number }) => (
  <g stroke="none">
    <circle cx={x} cy={y} r="5.5" className="fill-brand-green" />
    <circle cx={x} cy={y} r="2" className="fill-brand-yellow" />
  </g>
);

// Origin: the middle of the page. Each trace ends behind the sign-in card.
const TRACES: { d: string; node?: [number, number] }[] = [
  { d: "M1200 -420H620L470 -270H340L250 -180H150" },
  { d: "M640 -190H420L380 -150H150", node: [640, -190] },
  { d: "M1200 -250H760L640 -130H430L400 -100H150" },
  { d: "M540 -60H150", node: [540, -60] },
  { d: "M1200 -70H820L770 -20H150" },
  { d: "M600 60H460L420 20H150", node: [600, 60] },
  { d: "M1200 230H720L580 90H400L370 60H150" },
  { d: "M780 330H560L310 80H150", node: [780, 330] },
  { d: "M1200 480H860L800 420H560", node: [560, 420] },
  { d: "M-1200 -400H-640L-420 -180H-150" },
  { d: "M-700 -230H-600L-500 -130H-150", node: [-700, -230] },
  { d: "M-1200 -150H-800L-730 -80H-150" },
  { d: "M-480 -20H-150", node: [-480, -20] },
  { d: "M-1200 90H-660L-610 40H-150" },
  { d: "M-760 190H-420L-310 80H-150", node: [-760, 190] },
  { d: "M-1200 360H-560L-480 280H-330", node: [-330, 280] },
  { d: "M-110 -700V-480L-60 -430V-100" },
  { d: "M20 -340V-100", node: [20, -340] },
  { d: "M130 -700V-400L100 -370V-100" },
];

// Start order of the light pulses, so that neighbors do not move together
const PULSES = [
  0, 12, 5, 18, 9, 3, 14, 7, 16, 2, 11, 4, 13, 1, 17, 6, 10, 15, 8,
];

export const CircuitBackground = () => {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <svg
        aria-hidden
        viewBox="-1200 -700 2400 1400"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[1400px] w-[2400px] max-w-none -translate-x-1/2 -translate-y-1/2 [mask-image:radial-gradient(closest-side,black_45%,transparent)]",
          paused && "[&_*]:[animation-play-state:paused]",
        )}
      >
        <path
          className="stroke-border-control/40"
          d={TRACES.map(({ d }) => d).join("")}
        />
        {PULSES.map((trace, i) => (
          <path
            key={trace}
            pathLength={100}
            strokeWidth="2.5"
            strokeDasharray="7 200"
            strokeDashoffset="8"
            d={TRACES[trace].d}
            className={cn(
              "motion-safe:animate-trace-flow",
              i % 3 === 1 ? "stroke-primary" : "stroke-brand-green",
            )}
            style={{
              animationDelay: `${i * 0.65}s`,
              animationDuration: TRACES[trace].node ? "6s" : "9s",
            }}
          />
        ))}
        {TRACES.map(
          ({ node }, i) =>
            node && (
              <React.Fragment key={i}>
                <circle
                  cx={node[0]}
                  cy={node[1]}
                  r="6"
                  className="origin-center fill-brand-green/35 [transform-box:fill-box] motion-safe:animate-node-ring"
                  style={{ animationDelay: `${i * 0.4}s` }}
                />
                <Node x={node[0]} y={node[1]} />
              </React.Fragment>
            ),
        )}
      </svg>
      {/* WCAG 2.2.2: motion longer than 5 seconds needs a way to stop it */}
      <div className="absolute bottom-4 right-4 motion-reduce:hidden">
        <IconButton
          icon={paused ? Play : Pause}
          label={paused ? "Play animation" : "Pause animation"}
          onClick={() => setPaused(!paused)}
        />
      </div>
    </>
  );
};

// Two short traces that leave the icon of an empty state
export const CircuitAccent = () => (
  <svg
    aria-hidden
    viewBox="0 0 64 32"
    fill="none"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="absolute left-full top-0 ml-3 h-8 w-16"
  >
    <path className="stroke-border-control/60" d="M2 16H16L28 6H52M2 24H34" />
    <Node x={56} y={6} />
    <Node x={39} y={24} />
  </svg>
);
