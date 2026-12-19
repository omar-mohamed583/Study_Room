import { useLayoutEffect, useRef } from "react";
import FocusTimer from "~/components/ui/focus-timer/FocusTimer";
import useGlobalContext from "~/context/globalContext";
import video from "../assets/nature.mp4";
import image from "../assets/nature.webp";
import { createPortal } from "react-dom";
import type { LinksFunction, MetaFunction } from "react-router";
import lightLogo from "~/assets/light-logo.svg";
import darkLogo from "~/assets/dark-logo.svg";
import Button from "~/components/ui/global/Button";
import DesktopNotice from "~/components/ui/global/DesktopNotice";
import authMiddleware from "~/auth/authMiddleware";

export const links: LinksFunction = () => [
  {
    rel: "icon",
    type: "image/svg+xml",
    href: window.matchMedia("(prefers-color-scheme: dark)").matches
      ? darkLogo
      : lightLogo,
  },
];

export const meta: MetaFunction = () => [
  {
    title: "Study Planner - Focus Mode",
  },
  {
    name: "",
    content: "",
  },
];

export default function focusMode() {
  const { theme, setTheme } = useGlobalContext();

  useLayoutEffect(() => {
    setTheme("dark");
  }, []);

  if (!window.matchMedia("(pointer: fine)").matches)
    return <DesktopNotice page="Focus Mode" />;

  return (
    <>
      <Button
        className="fixed inset-bs-6 inset-s-6 bg-black/25 backdrop-blur-[2px] flex items-center gap-1 px-3.5 transition-colors hover:bg-black/50"
        navigation={{ to: "/focus-timer" }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-chevron-left preview-icon"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        Back
      </Button>
      <main className="mx-auto flex max-w-7xl md:p-7 p-4 fixed inset-s-1/2 inset-bs-1/2 -translate-1/2 rounded-4xl border-2 bg-black/5 backdrop-blur-[3px] md:px-12">
        <FocusTimer size="sm" />
      </main>

      <VideoComponent />
    </>
  );
}

function VideoComponent() {
  const videoRef = useRef<null | HTMLVideoElement>(null);
  const imageRef = useRef<null | HTMLImageElement>(null);

  return createPortal(
    <div
      className="fixed inset-s-1/2 inset-bs-1/2 -translate-1/2 grid [grid-template-areas:'stack'] *:[grid-area:stack] min-h-dvh w-full pointer-events-none *:block *:size-full place-items-center *:aspect-"
      draggable={false}
    >
      <img
        src={image}
        alt="nature image"
        style={{ filter: "blur(10px)", transition: "opacity 150ms ease" }}
        loading="eager"
        ref={imageRef}
      />
      <video
        src={video}
        autoPlay
        ref={videoRef}
        loop
        muted
        onCanPlay={() => {
          if (!videoRef.current || !imageRef.current) return;
          videoRef.current.style.opacity = "1";
          imageRef.current.style.opacity = "0";
        }}
      ></video>
    </div>,
    document.body,
  );
}

export const clientMiddleware = [authMiddleware];
