// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import en from "../../i18n/locales/en.json";
import huJson from "../../i18n/locales/hu.json";

let activeLang = "en";
const hu = huJson as unknown as Record<string, unknown>;

function lookup(tree: Record<string, unknown>, key: string): unknown {
	return key.split(".").reduce<unknown>((acc, part) => {
		if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
			return (acc as Record<string, unknown>)[part];
		}
		return undefined;
	}, tree);
}

function interpolate(template: string, vars?: Record<string, unknown>): string {
	if (!vars) return template;
	return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(vars[name] ?? ""));
}

vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string, vars?: Record<string, unknown>) => {
			const tree = activeLang === "hu" ? hu : (en as unknown as Record<string, unknown>);
			const found = lookup(tree, key);
			return typeof found === "string" ? interpolate(found, vars) : key;
		},
		i18n: { language: activeLang },
	}),
}));

import { TooltipProvider } from "../ui/index.js";
import { CheckInHeatmap } from "./CheckInHeatmap.js";

afterEach(() => {
	cleanup();
	activeLang = "en";
});

const TODAY = "2026-12-26";

function renderHeatmap(range: "7d" | "30d" | "1y") {
	return render(
		<TooltipProvider>
			<CheckInHeatmap
				today={TODAY}
				range={range}
				mode="all"
				selectedDate={TODAY}
				historyByDate={new Map()}
				onSelectDate={() => {}}
			/>
		</TooltipProvider>,
	);
}

describe("CheckInHeatmap localization", () => {
	it("renders English weekday headers, legend and day labels", () => {
		activeLang = "en";
		renderHeatmap("30d");
		for (const weekday of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
			expect(screen.getAllByText(weekday).length).toBeGreaterThan(0);
		}
		expect(screen.getAllByText("Today").length).toBeGreaterThan(0);
		expect(screen.queryByText("今天")).toBeNull();
	});

	it("renders English legend and 7d status labels", () => {
		activeLang = "en";
		renderHeatmap("7d");
		expect(screen.getAllByText(/Not checked in/).length).toBeGreaterThan(0);
		expect(screen.queryByText(/未打卡/)).toBeNull();
	});

	it("renders Hungarian labels when the language is hu", () => {
		activeLang = "hu";
		renderHeatmap("30d");
		expect(screen.getAllByText("Ma").length).toBeGreaterThan(0);
		expect(screen.queryByText("今天")).toBeNull();
	});

	it("renders the year grid legend in English", () => {
		activeLang = "en";
		renderHeatmap("1y");
		expect(screen.getByText("Less")).toBeTruthy();
		expect(screen.getByText("More")).toBeTruthy();
		expect(screen.queryByText("少")).toBeNull();
	});
});
