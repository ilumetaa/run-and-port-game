import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gearspire" },
      { name: "description", content: "Build a train of gears, spin a colossal foundry tower and upgrade your forge in this isometric pixel game." },
      { property: "og:title", content: "Gearspire" },
      { property: "og:description", content: "Build gears, spin the foundry tower and upgrade your forge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <iframe
      src="/game/index.html"
      title="Gearspire game"
      className="game-frame"
      allow="autoplay; fullscreen"
    />
  );
}
