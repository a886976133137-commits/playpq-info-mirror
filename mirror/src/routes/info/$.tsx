import { createFileRoute } from "@tanstack/react-router";
import { InfoApp } from "@/components/info/InfoApp";

export const Route = createFileRoute("/info/$")({
  component: InfoApp,
});
