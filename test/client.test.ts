import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EODHDClient } from "../src/client.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mockFetchOk(body: unknown = {}) {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)),
    headers: new Headers(),
  });
}

function createClient() {
  return new EODHDClient({ apiToken: "test-token", baseUrl: "https://eodhd.com/api/", timeout: 5000, maxRetries: 0 });
}

function getCalledUrl(mockFetch: ReturnType<typeof vi.fn>): string {
  return mockFetch.mock.calls[0][0];
}

function getCalledParams(mockFetch: ReturnType<typeof vi.fn>): URLSearchParams {
  return new URL(getCalledUrl(mockFetch)).searchParams;
}

function getCalledPathname(mockFetch: ReturnType<typeof vi.fn>): string {
  return new URL(getCalledUrl(mockFetch)).pathname;
}

function _getCalledMethod(mockFetch: ReturnType<typeof vi.fn>): string {
  return mockFetch.mock.calls[0][1].method;
}

// ---------------------------------------------------------------------------
// Constructor
// ---------------------------------------------------------------------------

describe("EODHDClient", () => {
  let fetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetch = mockFetchOk();
    vi.stubGlobal("fetch", fetch);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("constructor", () => {
    it("creates client with required apiToken", () => {
      const client = new EODHDClient({ apiToken: "abc" });
      expect(client).toBeInstanceOf(EODHDClient);
    });

    it("uses default baseUrl and timeout", async () => {
      const client = new EODHDClient({ apiToken: "abc" });
      await client.user();

      const url = getCalledUrl(fetch);
      expect(url).toContain("eodhd.com/api/");
    });

    it("accepts custom baseUrl", async () => {
      const client = new EODHDClient({ apiToken: "abc", baseUrl: "https://custom.api.com/v1/" });
      await client.user();

      const url = getCalledUrl(fetch);
      expect(url).toContain("custom.api.com/v1/");
    });

    it("passes apiToken in every request", async () => {
      const client = new EODHDClient({ apiToken: "secret-key" });
      await client.user();

      const url = getCalledUrl(fetch);
      expect(url).toContain("api_token=secret-key");
    });
  });

  describe("apiToken validation", () => {
    const savedEnv = process.env.EODHD_API_TOKEN;

    afterEach(() => {
      if (savedEnv !== undefined) {
        process.env.EODHD_API_TOKEN = savedEnv;
      } else {
        delete process.env.EODHD_API_TOKEN;
      }
    });

    it("throws if apiToken is empty string", () => {
      delete process.env.EODHD_API_TOKEN;
      expect(() => new EODHDClient({ apiToken: "" })).toThrow("apiToken is required");
    });

    it("throws if apiToken is whitespace only", () => {
      delete process.env.EODHD_API_TOKEN;
      expect(() => new EODHDClient({ apiToken: "   " })).toThrow("apiToken is required");
    });

    it("reads EODHD_API_TOKEN from env if no apiToken provided", () => {
      process.env.EODHD_API_TOKEN = "env-token";
      const client = new EODHDClient({});
      expect(client).toBeDefined();
    });

    it("throws if neither apiToken nor env var set", () => {
      delete process.env.EODHD_API_TOKEN;
      expect(() => new EODHDClient({})).toThrow("apiToken is required");
    });

    it("trims apiToken", async () => {
      const client = new EODHDClient({ apiToken: "  my-token  " });
      await client.user();

      const url = getCalledUrl(fetch);
      expect(url).toContain("api_token=my-token");
    });

    it("trims env var token", async () => {
      process.env.EODHD_API_TOKEN = "  env-trimmed  ";
      const client = new EODHDClient({});
      await client.user();

      const url = getCalledUrl(fetch);
      expect(url).toContain("api_token=env-trimmed");
    });

    it("prefers explicit apiToken over env var", async () => {
      process.env.EODHD_API_TOKEN = "env-token";
      const client = new EODHDClient({ apiToken: "explicit-token" });
      await client.user();

      const url = getCalledUrl(fetch);
      expect(url).toContain("api_token=explicit-token");
    });
  });

  // ── Exposes sub-modules ─────────────────────────────────────────────────

  describe("sub-module exposure", () => {
    it("exposes calendar as a direct property", () => {
      const client = createClient();
      expect(client.calendar).toBeDefined();
      expect(typeof client.calendar.earnings).toBe("function");
      expect(typeof client.calendar.trends).toBe("function");
      expect(typeof client.calendar.ipos).toBe("function");
      expect(typeof client.calendar.splits).toBe("function");
      expect(typeof client.calendar.dividends).toBe("function");
    });

    it("exposes exchanges as a direct property", () => {
      const client = createClient();
      expect(client.exchanges).toBeDefined();
      expect(typeof client.exchanges.list).toBe("function");
      expect(typeof client.exchanges.symbols).toBe("function");
      expect(typeof client.exchanges.details).toBe("function");
      expect(typeof client.exchanges.symbolChangeHistory).toBe("function");
      expect(typeof client.exchanges.detailsV2List).toBe("function");
      expect(typeof client.exchanges.detailsV2).toBe("function");
    });

    it("exposes treasury as a direct property", () => {
      const client = createClient();
      expect(client.treasury).toBeDefined();
      expect(typeof client.treasury.billRates).toBe("function");
      expect(typeof client.treasury.yieldRates).toBe("function");
      expect(typeof client.treasury.longTermRates).toBe("function");
      expect(typeof client.treasury.realYieldRates).toBe("function");
    });

    it("exposes government as a direct property", () => {
      const client = createClient();
      expect(client.government).toBeDefined();
      expect(typeof client.government.congressionalTrades).toBe("function");
    });

    it("exposes cboe as a direct property", () => {
      const client = createClient();
      expect(client.cboe).toBeDefined();
      expect(typeof client.cboe.indices).toBe("function");
      expect(typeof client.cboe.index).toBe("function");
    });

    it("exposes commodities as a direct property", () => {
      const client = createClient();
      expect(client.commodities).toBeDefined();
      expect(typeof client.commodities.history).toBe("function");
    });

    it("exposes marketplace with all providers", () => {
      const client = createClient();
      expect(client.marketplace).toBeDefined();
      expect(client.marketplace.unicornbay).toBeDefined();
      expect(client.marketplace.praams).toBeDefined();
      expect(client.marketplace.investverte).toBeDefined();
    });
  });

  // ── Delegation: EOD & Price Data ────────────────────────────────────────

  describe("EOD delegation", () => {
    it("eod() calls /eod/{ticker}", async () => {
      const client = createClient();
      await client.eod("AAPL.US", { from: "2025-01-01" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/eod/AAPL.US");
      expect(url).toContain("from=2025-01-01");
    });

    it("realTime() calls /real-time/{ticker}", async () => {
      const client = createClient();
      await client.realTime("MSFT.US");

      expect(getCalledUrl(fetch)).toContain("/real-time/MSFT.US");
    });

    it("intraday() calls /intraday/{ticker}", async () => {
      const client = createClient();
      await client.intraday("TSLA.US", { interval: "5m" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/intraday/TSLA.US");
      expect(url).toContain("interval=5m");
    });

    it("usQuoteDelayed() calls /us-quote-delayed", async () => {
      const client = createClient();
      await client.usQuoteDelayed({ s: "AAPL" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/us-quote-delayed");
      expect(url).toContain("s=AAPL");
    });

    it("bulkEod() calls /eod-bulk-last-day/{exchange}", async () => {
      const client = createClient();
      await client.bulkEod("US", { date: "2025-01-15" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/eod-bulk-last-day/US");
      expect(url).toContain("date=2025-01-15");
    });

    it("dividends() calls /div/{ticker}", async () => {
      const client = createClient();
      await client.dividends("AAPL.US", { from: "2024-01-01" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/div/AAPL.US");
      expect(url).toContain("from=2024-01-01");
    });

    it("splits() calls /splits/{ticker}", async () => {
      const client = createClient();
      await client.splits("AAPL.US");

      expect(getCalledUrl(fetch)).toContain("/splits/AAPL.US");
    });

    it("historicalMarketCap() calls /historical-market-cap/{ticker}", async () => {
      const client = createClient();
      await client.historicalMarketCap("AAPL.US");

      expect(getCalledUrl(fetch)).toContain("/historical-market-cap/AAPL.US");
    });

    it("ticks() calls /ticks", async () => {
      const client = createClient();
      await client.ticks({ s: "AAPL", limit: 10 });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/ticks");
      expect(url).toContain("s=AAPL");
      expect(url).toContain("limit=10");
    });
  });

  // ── Delegation: Fundamentals ────────────────────────────────────────────

  describe("Fundamentals delegation", () => {
    it("fundamentals() calls /fundamentals/{ticker}", async () => {
      const client = createClient();
      await client.fundamentals("AAPL.US", { filter: "General" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/fundamentals/AAPL.US");
      expect(url).toContain("filter=General");
    });

    it("bulkFundamentals() calls /bulk-fundamentals/{exchange}", async () => {
      const client = createClient();
      await client.bulkFundamentals("US", { symbols: "AAPL,MSFT" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/bulk-fundamentals/US");
      expect(url).toContain("symbols=AAPL%2CMSFT");
    });

    it("fundamentalsV1_1() calls /v1.1/fundamentals/{ticker}", async () => {
      const client = createClient();
      await client.fundamentalsV1_1("AAPL.US", { filter: "Earnings" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/v1.1/fundamentals/AAPL.US");
      expect(url).toContain("filter=Earnings");
    });

    it("bulkFundamentalsV1_1() calls /v1.1/bulk-fundamentals/{exchange}", async () => {
      const client = createClient();
      await client.bulkFundamentalsV1_1("US", { symbols: "AAPL,MSFT" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/v1.1/bulk-fundamentals/US");
      expect(url).toContain("symbols=AAPL%2CMSFT");
    });
  });

  // ── Delegation: News & Sentiment ────────────────────────────────────────

  describe("News delegation", () => {
    it("news() calls /news", async () => {
      const client = createClient();
      await client.news({ s: "AAPL.US", limit: 5 });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/news");
      expect(url).toContain("s=AAPL.US");
      expect(url).toContain("limit=5");
    });

    it("news() forwards direction", async () => {
      const client = createClient();
      await client.news({ from: "2026-10-01", to: "2026-10-07", direction: 1, offset: 10 });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/news");
      expect(url).toContain("direction=1");
      expect(url).toContain("from=2026-10-01");
      expect(url).toContain("to=2026-10-07");
    });

    it("sentiments() calls /sentiments", async () => {
      const client = createClient();
      await client.sentiments({ s: "AAPL.US" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/sentiments");
      expect(url).toContain("s=AAPL.US");
    });

    it("newsWordWeights() calls /news-word-weights", async () => {
      const client = createClient();
      await client.newsWordWeights({ s: "AAPL.US" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/news-word-weights");
    });
  });

  // ── Delegation: Screening & Search ──────────────────────────────────────

  describe("Screening delegation", () => {
    it("screener() calls /screener", async () => {
      const client = createClient();
      await client.screener({ filters: "market_capitalization>100000000000" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/screener");
    });

    it("search() calls /search/{query}", async () => {
      const client = createClient();
      await client.search("Apple", { limit: 10, type: "stock" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/search/Apple");
      expect(url).toContain("limit=10");
      expect(url).toContain("type=stock");
    });

    it("idMapping() calls /id-mapping", async () => {
      const client = createClient();
      await client.idMapping({ "filter[isin]": "US0378331005" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/id-mapping");
    });

    it("technical() calls /technical/{ticker}", async () => {
      const client = createClient();
      await client.technical("AAPL.US", { function: "sma", period: 50 });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/technical/AAPL.US");
      expect(url).toContain("function=sma");
      expect(url).toContain("period=50");
    });
  });

  // ── Delegation: Corporate ───────────────────────────────────────────────

  describe("Corporate delegation", () => {
    it("insiderTransactions() calls /insider-transactions", async () => {
      const client = createClient();
      await client.insiderTransactions({ code: "AAPL" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/insider-transactions");
      expect(url).toContain("code=AAPL");
    });

    it("insiderTransactionsV2() calls /sec-filings/{symbol}/form4", async () => {
      const client = createClient();
      await client.insiderTransactionsV2("AAPL", { "page[limit]": 5 });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/sec-filings/AAPL/form4");
      // URLSearchParams percent-encodes square brackets in keys
      expect(url).toMatch(/page%5Blimit%5D=5|page\[limit\]=5/);
    });
  });

  // ── Delegation: Macro ───────────────────────────────────────────────────

  describe("Macro delegation", () => {
    it("macroIndicator() calls /macro-indicator/{country}", async () => {
      const client = createClient();
      await client.macroIndicator("USA", { indicator: "gdp_current_usd" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/macro-indicator/USA");
      expect(url).toContain("indicator=gdp_current_usd");
    });

    it("economicEvents() calls /economic-events", async () => {
      const client = createClient();
      await client.economicEvents({ country: "US", from: "2025-01-01" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/economic-events");
      expect(url).toContain("country=US");
      expect(url).toContain("from=2025-01-01");
    });
  });

  // ── Delegation: User ────────────────────────────────────────────────────

  describe("User delegation", () => {
    it("user() calls /user", async () => {
      const client = createClient();
      await client.user();

      expect(getCalledUrl(fetch)).toContain("/user");
    });

    it("logo() calls /logo/{symbol}", async () => {
      const client = createClient();
      await client.logo("AAPL.US");

      expect(getCalledUrl(fetch)).toContain("/logo/AAPL.US");
    });

    it("logoSvg() calls /logo-svg/{symbol}", async () => {
      const client = createClient();
      await client.logoSvg("AAPL.US");

      expect(getCalledUrl(fetch)).toContain("/logo-svg/AAPL.US");
    });
  });

  // ── Calendar (direct property) ──────────────────────────────────────────

  describe("Calendar (via direct property)", () => {
    it("calendar.earnings() calls /calendar/earnings", async () => {
      const client = createClient();
      await client.calendar.earnings({ symbols: "AAPL.US" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/calendar/earnings");
      expect(url).toContain("symbols=AAPL.US");
    });

    it("calendar.trends() calls /calendar/trends", async () => {
      const client = createClient();
      await client.calendar.trends({ symbols: "AAPL.US" });

      expect(getCalledUrl(fetch)).toContain("/calendar/trends");
    });

    it("calendar.ipos() calls /calendar/ipos", async () => {
      const client = createClient();
      await client.calendar.ipos();

      expect(getCalledUrl(fetch)).toContain("/calendar/ipos");
    });

    it("calendar.splits() calls /calendar/splits", async () => {
      const client = createClient();
      await client.calendar.splits();

      expect(getCalledUrl(fetch)).toContain("/calendar/splits");
    });

    it("calendar.dividends() calls /calendar/dividends", async () => {
      const client = createClient();
      await client.calendar.dividends();

      expect(getCalledUrl(fetch)).toContain("/calendar/dividends");
    });
  });

  // ── Exchanges (direct property) ─────────────────────────────────────────

  describe("Exchanges (via direct property)", () => {
    it("exchanges.list() calls /exchanges-list/", async () => {
      const client = createClient();
      await client.exchanges.list();

      expect(getCalledUrl(fetch)).toContain("/exchanges-list/");
    });

    it("exchanges.symbols() calls /exchange-symbol-list/{code}", async () => {
      const client = createClient();
      await client.exchanges.symbols("US");

      expect(getCalledUrl(fetch)).toContain("/exchange-symbol-list/US");
    });

    it("exchanges.details() calls /exchange-details/{code}", async () => {
      const client = createClient();
      await client.exchanges.details("US");

      expect(getCalledUrl(fetch)).toContain("/exchange-details/US");
    });

    it("exchanges.symbolChangeHistory() calls /symbol-change-history", async () => {
      const client = createClient();
      await client.exchanges.symbolChangeHistory();

      expect(getCalledUrl(fetch)).toContain("/symbol-change-history");
    });

    it("exchanges.detailsV2List() calls /v2/exchange-details", async () => {
      const client = createClient();
      await client.exchanges.detailsV2List();

      expect(getCalledUrl(fetch)).toContain("/v2/exchange-details");
    });

    it("exchanges.detailsV2() calls /v2/exchange-details/{code}", async () => {
      const client = createClient();
      await client.exchanges.detailsV2("US");

      expect(getCalledUrl(fetch)).toContain("/v2/exchange-details/US");
    });

    it("exchanges.detailsV2() encodes exchange code", async () => {
      const client = createClient();
      await client.exchanges.detailsV2("X Y");

      expect(getCalledUrl(fetch)).toContain("/v2/exchange-details/X%20Y");
    });
  });

  // ── Treasury (direct property) ──────────────────────────────────────────

  describe("Treasury (via direct property)", () => {
    it("treasury.billRates() calls /ust/bill-rates", async () => {
      const client = createClient();
      await client.treasury.billRates();

      expect(getCalledUrl(fetch)).toContain("/ust/bill-rates");
    });

    it("treasury.yieldRates() calls /ust/yield-rates", async () => {
      const client = createClient();
      await client.treasury.yieldRates();

      expect(getCalledUrl(fetch)).toContain("/ust/yield-rates");
    });

    it("treasury.longTermRates() calls /ust/long-term-rates", async () => {
      const client = createClient();
      await client.treasury.longTermRates();

      expect(getCalledUrl(fetch)).toContain("/ust/long-term-rates");
    });

    it("treasury.realYieldRates() calls /ust/real-yield-rates", async () => {
      const client = createClient();
      await client.treasury.realYieldRates();

      expect(getCalledUrl(fetch)).toContain("/ust/real-yield-rates");
    });
  });

  describe("Government (via direct property)", () => {
    it("government.congressionalTrades() calls /congressional-trades with filters", async () => {
      const client = createClient();
      await client.government.congressionalTrades({ chamber: "senate", "page[limit]": 5 });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/congressional-trades");
      expect(url).toContain("chamber=senate");
      expect(url).toContain("page%5Blimit%5D=5");
    });

    it("congressionalTrades() sends every filter as a bare query param", async () => {
      const client = createClient();
      const filters = {
        symbol: "BRK.B",
        chamber: "house",
        bioguide_id: "S000250",
        transaction_type: "purchase,sale",
        transaction_date_from: "2026-01-01",
        transaction_date_to: "2026-06-30",
        disclosure_date_from: "2026-01-15",
        disclosure_date_to: "2026-07-31",
        "page[offset]": 20,
        "page[limit]": 100,
      } as const;
      await client.congressionalTrades(filters);

      const url = new URL(getCalledUrl(fetch));
      expect(url.pathname).toBe("/api/congressional-trades");
      for (const [name, value] of Object.entries(filters)) {
        expect(url.searchParams.get(name)).toBe(String(value));
      }
    });
  });

  // ── CBOE (direct property) ──────────────────────────────────────────────

  describe("CBOE (via direct property)", () => {
    it("cboe.indices() calls /cboe/indices", async () => {
      const client = createClient();
      await client.cboe.indices();

      expect(getCalledUrl(fetch)).toContain("/cboe/indices");
    });

    it("cboe.index() calls /cboe/index", async () => {
      const client = createClient();
      await client.cboe.index({
        "filter[index_code]": "BUK100P",
        "filter[feed_type]": "eod",
        "filter[date]": "2025-01-15",
      });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/cboe/index");
    });
  });

  // ── Commodities (direct property) ────────────────────────────────────────

  describe("Commodities (via direct property)", () => {
    it("commodities.history() calls /commodities/historical/{code}", async () => {
      const client = createClient();
      await client.commodities.history("WTI");

      expect(getCalledUrl(fetch)).toContain("/commodities/historical/WTI");
    });

    it("commodities.history() passes interval param", async () => {
      const client = createClient();
      await client.commodities.history("NATURAL_GAS", { interval: "daily" });

      const url = getCalledUrl(fetch);
      expect(url).toContain("/commodities/historical/NATURAL_GAS");
      expect(url).toContain("interval=daily");
    });
  });

  // ── Sub-module exposure: new APIs ────────────────────────────────────────

  describe("sub-module exposure: credit risk, sanctions, interest rates", () => {
    it("exposes creditRisk as a direct property", () => {
      const client = createClient();
      expect(client.creditRisk).toBeDefined();
      expect(typeof client.creditRisk.sovereignRiskPremium).toBe("function");
      expect(typeof client.creditRisk.sovereignCreditRatings).toBe("function");
      expect(typeof client.creditRisk.sovereignCdsSpreads).toBe("function");
      expect(typeof client.creditRisk.sovereignDefaultSpreads).toBe("function");
      expect(typeof client.creditRisk.corporateCmdi).toBe("function");
      expect(typeof client.creditRisk.corporateHqmYields).toBe("function");
      expect(typeof client.creditRisk.cdsMarketAggregates).toBe("function");
    });

    it("exposes sanctions as a direct property", () => {
      const client = createClient();
      expect(client.sanctions).toBeDefined();
      expect(typeof client.sanctions.entities).toBe("function");
      expect(typeof client.sanctions.vessels).toBe("function");
      expect(typeof client.sanctions.programs).toBe("function");
      expect(typeof client.sanctions.sources).toBe("function");
    });

    it("exposes interestRates as a direct property", () => {
      const client = createClient();
      expect(client.interestRates).toBeDefined();
      expect(typeof client.interestRates.referenceRates).toBe("function");
      expect(typeof client.interestRates.policyRates).toBe("function");
      expect(typeof client.interestRates.fundingStress).toBe("function");
    });
  });

  // ── Delegation: Credit & Sovereign Risk ─────────────────────────────────

  describe("Credit & Sovereign Risk delegation", () => {
    it("sovereignRiskPremium() calls /credit-risk/sovereign/risk-premium", async () => {
      const client = createClient();
      await client.sovereignRiskPremium({ "filter[country]": "USA" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/sovereign/risk-premium");
      expect(getCalledParams(fetch).get("filter[country]")).toBe("USA");
    });

    it("sovereignCreditRatings() calls /credit-risk/sovereign/credit-ratings", async () => {
      const client = createClient();
      await client.sovereignCreditRatings({ "filter[country]": "USA" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/sovereign/credit-ratings");
    });

    it("sovereignCdsSpreads() calls /credit-risk/sovereign/cds-spreads", async () => {
      const client = createClient();
      await client.sovereignCdsSpreads({ "filter[country]": "USA" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/sovereign/cds-spreads");
    });

    it("sovereignDefaultSpreads() calls /credit-risk/sovereign/default-spreads", async () => {
      const client = createClient();
      await client.sovereignDefaultSpreads({ "filter[rating]": "Aaa" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/sovereign/default-spreads");
    });

    it("corporateCmdi() calls /credit-risk/corporate/cmdi", async () => {
      const client = createClient();
      await client.corporateCmdi({ "filter[from]": "2024-01-01" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/corporate/cmdi");
    });

    it("corporateHqmYields() calls /credit-risk/corporate/hqm-yields", async () => {
      const client = createClient();
      await client.corporateHqmYields({ "filter[type]": "spot" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/corporate/hqm-yields");
    });

    it("cdsMarketAggregates() calls /credit-risk/cds-market/aggregates", async () => {
      const client = createClient();
      await client.cdsMarketAggregates({ "filter[metric]": "gross_notional" });

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/cds-market/aggregates");
    });

    it("creditRisk.sovereignRiskPremium() (direct property) calls the same endpoint", async () => {
      const client = createClient();
      await client.creditRisk.sovereignRiskPremium();

      expect(getCalledPathname(fetch)).toBe("/api/credit-risk/sovereign/risk-premium");
    });
  });

  // ── Delegation: ETF Holdings ────────────────────────────────────────────

  describe("ETF Holdings delegation", () => {
    it("exposes etf as a direct property", () => {
      const client = createClient();
      expect(typeof client.etf.holdings).toBe("function");
      expect(typeof client.etf.heldBy).toBe("function");
    });

    it("etfHoldings() calls /etf/holdings/{ticker} with no pagination", async () => {
      const client = createClient();
      await client.etfHoldings("XLE");

      expect(getCalledPathname(fetch)).toBe("/api/etf/holdings/XLE");
      const p = getCalledParams(fetch);
      expect(p.has("page[offset]")).toBe(false);
      expect(p.has("page[limit]")).toBe(false);
    });

    it("etfHoldings() returns Holdings as a list of positions", async () => {
      const position = { Code: "XOM", Exchange: "US", "Assets_%": 22.5, Payoff_Profile: "Long" };
      fetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { Holdings: [position], Holdings_Count: 1 }, meta: [], links: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

      const res = await createClient().etfHoldings("XLE");
      const exxon = res.data.Holdings.find((p) => p.Code === "XOM" && p.Exchange === "US");

      expect(exxon?.["Assets_%"]).toBe(22.5);
      expect(exxon?.Payoff_Profile).toBe("Long");
    });

    it("etfHeldBy() calls /etf/security/{ticker}/held-by with page[offset] and page[limit]", async () => {
      const client = createClient();
      await client.etfHeldBy("NVDA", { "page[offset]": 0, "page[limit]": 3 });

      expect(getCalledPathname(fetch)).toBe("/api/etf/security/NVDA/held-by");
      const p = getCalledParams(fetch);
      expect(p.get("page[offset]")).toBe("0");
      expect(p.get("page[limit]")).toBe("3");
    });

    it("etfHeldBy() encodes a ticker with an exchange suffix and sends no pagination by default", async () => {
      const client = createClient();
      await client.etfHeldBy("ASML.AS");

      expect(getCalledPathname(fetch)).toBe("/api/etf/security/ASML.AS/held-by");
      expect(getCalledParams(fetch).has("page[limit]")).toBe(false);
    });
  });

  // ── Delegation: Sanctions ───────────────────────────────────────────────

  describe("Sanctions delegation", () => {
    it("sanctionsEntities() calls /sanctions/entities with bare query params", async () => {
      const client = createClient();
      await client.sanctionsEntities({ country: "RU", type: "individual", q: "ivan", active: true });

      const url = getCalledUrl(fetch);
      expect(getCalledPathname(fetch)).toBe("/api/sanctions/entities");
      // Bare query params, NOT filter[...]
      expect(url).toContain("country=RU");
      expect(url).toContain("type=individual");
      expect(url).toContain("q=ivan");
      expect(url).toContain("active=true");
      // No legacy filter[...] keys (check both raw and URL-encoded bracket forms)
      expect(url).not.toContain("filter[");
      expect(url).not.toContain("filter%5B");
    });

    it("sanctionsVessels() calls /sanctions/vessels with bare query params", async () => {
      const client = createClient();
      await client.sanctionsVessels({ flag: "PA", imo: "9074729", vessel_type: "tanker" });

      const url = getCalledUrl(fetch);
      expect(getCalledPathname(fetch)).toBe("/api/sanctions/vessels");
      // Bare query params, NOT filter[...]
      expect(url).toContain("flag=PA");
      expect(url).toContain("imo=9074729");
      expect(url).toContain("vessel_type=tanker");
      // No legacy filter[...] keys (check both raw and URL-encoded bracket forms)
      expect(url).not.toContain("filter[");
      expect(url).not.toContain("filter%5B");
    });

    it("sanctionsPrograms() calls /sanctions/programs", async () => {
      const client = createClient();
      await client.sanctionsPrograms();

      expect(getCalledPathname(fetch)).toBe("/api/sanctions/programs");
    });

    it("sanctionsSources() calls /sanctions/sources", async () => {
      const client = createClient();
      await client.sanctionsSources();

      expect(getCalledPathname(fetch)).toBe("/api/sanctions/sources");
    });

    it("sanctions.entities() (direct property) calls the same endpoint", async () => {
      const client = createClient();
      await client.sanctions.entities();

      expect(getCalledPathname(fetch)).toBe("/api/sanctions/entities");
    });
  });

  // ── Delegation: Interest Rates & Spreads ────────────────────────────────

  describe("Interest Rates & Spreads delegation", () => {
    it("referenceRates() calls /rates/reference-rates", async () => {
      const client = createClient();
      await client.referenceRates({ "filter[currency]": "USD" });

      expect(getCalledPathname(fetch)).toBe("/api/rates/reference-rates");
    });

    it("policyRates() calls /rates/policy-rates", async () => {
      const client = createClient();
      await client.policyRates({ "filter[country]": "US" });

      expect(getCalledPathname(fetch)).toBe("/api/rates/policy-rates");
    });

    it("fundingStress() calls /spreads/funding-stress", async () => {
      const client = createClient();
      await client.fundingStress({ "filter[code]": "EFFR_SOFR" });

      expect(getCalledPathname(fetch)).toBe("/api/spreads/funding-stress");
    });

    it("interestRates.referenceRates() (direct property) calls the same endpoint", async () => {
      const client = createClient();
      await client.interestRates.referenceRates();

      expect(getCalledPathname(fetch)).toBe("/api/rates/reference-rates");
    });
  });

  // ── Wire-level query params: Credit & Sovereign Risk ────────────────────

  describe("Credit & Sovereign Risk query params", () => {
    it("sovereignRiskPremium() serializes each filter[...] value on the wire", async () => {
      const client = createClient();
      await client.creditRisk.sovereignRiskPremium({
        "filter[country]": "USA",
        "filter[region]": "North America",
        "filter[as_of]": "2026-01-01",
      });

      const p = getCalledParams(fetch);
      expect(p.get("filter[country]")).toBe("USA");
      expect(p.get("filter[region]")).toBe("North America");
      expect(p.get("filter[as_of]")).toBe("2026-01-01");
    });

    it("corporateHqmYields() supports comma-separated type and tenor values", async () => {
      const client = createClient();
      await client.creditRisk.corporateHqmYields({ "filter[type]": "spot,par", "filter[tenor]": "5,10,30" });

      const p = getCalledParams(fetch);
      expect(p.get("filter[type]")).toBe("spot,par");
      expect(p.get("filter[tenor]")).toBe("5,10,30");
    });

    it("cdsMarketAggregates() serializes metric, dimension, value and region filters", async () => {
      const client = createClient();
      await client.creditRisk.cdsMarketAggregates({
        "filter[metric]": "gross_notional",
        "filter[dimension]": "cleared_status",
        "filter[value]": "Cleared",
        "filter[region]": "North America",
      });

      const p = getCalledParams(fetch);
      expect(p.get("filter[metric]")).toBe("gross_notional");
      expect(p.get("filter[dimension]")).toBe("cleared_status");
      expect(p.get("filter[value]")).toBe("Cleared");
      expect(p.get("filter[region]")).toBe("North America");
    });

    it("serializes pagination page[offset]=0 and page[limit]=100 (0 boundary is kept)", async () => {
      const client = createClient();
      await client.creditRisk.sovereignCreditRatings({ "page[offset]": 0, "page[limit]": 100 });

      const p = getCalledParams(fetch);
      expect(p.get("page[offset]")).toBe("0");
      expect(p.get("page[limit]")).toBe("100");
    });
  });

  // ── Wire-level query params: Interest Rates & Spreads ───────────────────

  describe("Interest Rates query params", () => {
    it("referenceRates() serializes filter[currency] and filter[code]", async () => {
      const client = createClient();
      await client.interestRates.referenceRates({ "filter[currency]": "USD", "filter[code]": "SOFR" });

      const p = getCalledParams(fetch);
      expect(p.get("filter[currency]")).toBe("USD");
      expect(p.get("filter[code]")).toBe("SOFR");
    });

    it("policyRates() serializes country and central_bank filters", async () => {
      const client = createClient();
      await client.interestRates.policyRates({ "filter[country]": "US", "filter[central_bank]": "FED" });

      const p = getCalledParams(fetch);
      expect(p.get("filter[country]")).toBe("US");
      expect(p.get("filter[central_bank]")).toBe("FED");
    });

    it("fundingStress() serializes filter[code] and emits no pagination", async () => {
      const client = createClient();
      await client.interestRates.fundingStress({ "filter[code]": "EFFR_SOFR" });

      const p = getCalledParams(fetch);
      expect(p.get("filter[code]")).toBe("EFFR_SOFR");
      expect(p.get("page[offset]")).toBeNull();
      expect(p.get("page[limit]")).toBeNull();
    });
  });

  // ── Wire-level query params: Sanctions ──────────────────────────────────

  describe("Sanctions query params", () => {
    it("entities() serializes active:true as the string 'true'", async () => {
      const client = createClient();
      await client.sanctions.entities({ active: true });

      expect(getCalledParams(fetch).get("active")).toBe("true");
    });

    it("entities() serializes active:false as the string 'false' (not dropped)", async () => {
      const client = createClient();
      await client.sanctions.entities({ active: false });

      expect(getCalledParams(fetch).get("active")).toBe("false");
    });

    it("entities() accepts the string form active:'false'", async () => {
      const client = createClient();
      await client.sanctions.entities({ active: "false" });

      expect(getCalledParams(fetch).get("active")).toBe("false");
    });

    it("entities() combines bare filters with page[...] pagination (no filter[...] wrapping)", async () => {
      const client = createClient();
      await client.sanctions.entities({ country: "RU", "page[offset]": 20, "page[limit]": 50 });

      const p = getCalledParams(fetch);
      expect(p.get("country")).toBe("RU");
      expect(p.get("page[offset]")).toBe("20");
      expect(p.get("page[limit]")).toBe("50");
      expect(p.get("filter[country]")).toBeNull();
    });

    it("programs() takes no params and emits no pagination", async () => {
      const client = createClient();
      await client.sanctions.programs();

      const p = getCalledParams(fetch);
      expect(getCalledUrl(fetch)).toContain("/sanctions/programs");
      expect(p.get("page[offset]")).toBeNull();
      expect(p.get("page[limit]")).toBeNull();
    });

    it("sources() takes no params and emits no pagination", async () => {
      const client = createClient();
      await client.sanctions.sources();

      const p = getCalledParams(fetch);
      expect(getCalledUrl(fetch)).toContain("/sanctions/sources");
      expect(p.get("page[offset]")).toBeNull();
      expect(p.get("page[limit]")).toBeNull();
    });
  });
});
