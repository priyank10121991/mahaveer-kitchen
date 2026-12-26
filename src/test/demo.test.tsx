import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoContent } from "@/components/app/DemoDashboard";
import { DEMO_VIEW_IDS } from "@/lib/demo-data";

afterEach(cleanup);

describe("portfolio demo modules", () => {
  for (const view of DEMO_VIEW_IDS) {
    it(`keeps ${view} sample-labelled and free of editing controls`, () => {
      render(<DemoContent view={view} />);
      expect(screen.getAllByText(/sample/i).length).toBeGreaterThan(0);
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByRole("textbox")).toBeNull();
    });
  }
});
