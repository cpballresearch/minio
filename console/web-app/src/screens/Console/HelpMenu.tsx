// This file is part of MinIO Console Server
// Copyright (c) 2023 MinIO, Inc.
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

import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { CircleHelp, X } from "lucide-react";
import { useSelector } from "react-redux";
import { AppState, useAppDispatch } from "../../store";
import { setHelpTabName } from "../../systemSlice";
import { IconButton } from "../../components/ui/button";
import { Tabs } from "../../components/ui/tabs";
import { DocItem } from "./HelpMenu.types";
import HelpItem from "./HelpItem";
import MoreLink from "../../common/MoreLink";

const helpTopics: Record<
  string,
  Record<string, { header: string | null; links: DocItem[] } | undefined>
> = require("../Console/helpTopics.json");

const KINDS = [
  {
    id: "docs",
    label: "Documentation",
    more: "Visit MinIO Documentation",
    link: "https://docs.min.io/?ref=con",
  },
  {
    id: "video",
    label: "Video",
    more: "Visit MinIO Videos",
    link: "https://resources.min.io/l/library?contentType=video",
  },
  {
    id: "blog",
    label: "Blog",
    more: "Visit MinIO Blog",
    link: "https://blog.min.io/?ref=con",
  },
];

const HelpMenu = () => {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState<boolean>(false);
  const ref = useRef<HTMLDivElement>(null);

  const helpName = useSelector((state: AppState) => state.system.helpName);
  const tabName = useSelector((state: AppState) => state.system.helpTabName);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        document.getElementById("help-button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const topic = helpTopics[helpName] || { docs: helpTopics.help.docs };
  const tabs = KINDS.filter((kind) => topic[kind.id]?.links.length).map(
    ({ id, label, more, link }) => ({
      id,
      label,
      content: (
        <div className="flex flex-col gap-4 p-card">
          {topic[id]!.header && (
            <div className="border-b pb-4">
              <ReactMarkdown>{topic[id]!.header!}</ReactMarkdown>
            </div>
          )}
          {topic[id]!.links.map((item) => (
            <HelpItem
              key={item.url + item.title}
              item={item}
              displayImage={id !== "docs"}
            />
          ))}
          <div className="border-t pt-3">
            <MoreLink text={more} link={link} />
          </div>
        </div>
      ),
    }),
  );
  const current = tabs.some((tab) => tab.id === tabName)
    ? tabName
    : tabs[0]?.id;

  return (
    <div ref={ref} className="md:relative">
      <IconButton
        id="help-button"
        icon={CircleHelp}
        label="Help"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          role="dialog"
          aria-label="Help"
          className="absolute inset-x-3 top-full z-40 mt-2 flex max-h-[70dvh] flex-col rounded-lg border bg-surface shadow-lg motion-safe:animate-fade-in md:left-auto md:right-0 md:w-[min(36rem,calc(100vw-22rem))]"
        >
          <div className="absolute right-1 top-0 z-10">
            <IconButton
              icon={X}
              label="Close help"
              onClick={() => setOpen(false)}
            />
          </div>
          <Tabs
            label="Help"
            value={current}
            onChange={(id) => dispatch(setHelpTabName(id))}
            tabs={tabs}
          />
        </div>
      )}
    </div>
  );
};

export default HelpMenu;
