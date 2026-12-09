-- =====================================================================
-- 美股羅盤 (US Flow HK) — Phase 1 + Phase 2 Forward-Compatible Schema
-- PostgreSQL 16 (兼容 Supabase / Neon / 標準 PostgreSQL)
-- 使用方式：直接貼入 Supabase 或 Neon 嘅 SQL Editor 執行即可建表
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. 證券主檔（Tier 1 核心 ~650 隻 + Tier 2 擴展池）
CREATE TABLE IF NOT EXISTS securities (
    ticker            VARCHAR(16) PRIMARY KEY,
    cik_10            CHAR(10) UNIQUE,
    company_name      TEXT NOT NULL,
    company_name_zh   TEXT,
    gics_sector       VARCHAR(64),
    sector_etf        VARCHAR(16),
    is_etf            BOOLEAN NOT NULL DEFAULT FALSE,
    universe_tier     SMALLINT NOT NULL DEFAULT 2,
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_securities_sector ON securities (sector_etf) WHERE is_active = TRUE;

-- 2. 宏觀數據層（硬性守衛：只准存入聯邦公有領域免費序列）
CREATE TABLE IF NOT EXISTS macro_series (
    series_id                 VARCHAR(40) PRIMARY KEY,
    source                    VARCHAR(24) NOT NULL,
    display_name_zh           TEXT NOT NULL,
    unit                      VARCHAR(24) NOT NULL,
    frequency                 VARCHAR(16) NOT NULL,
    is_public_domain_verified BOOLEAN NOT NULL CHECK (is_public_domain_verified = TRUE),
    last_synced_at            TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS macro_observations (
    series_id     VARCHAR(40) NOT NULL REFERENCES macro_series(series_id),
    obs_date      DATE NOT NULL,
    value         NUMERIC(14, 6) NOT NULL,
    prev_delta    NUMERIC(14, 6),
    PRIMARY KEY (series_id, obs_date)
);

-- 3. SEC 公告與標準化季度財報
CREATE TABLE IF NOT EXISTS sec_filings (
    accession_no     VARCHAR(25) PRIMARY KEY,
    ticker           VARCHAR(16) NOT NULL REFERENCES securities(ticker),
    form_type        VARCHAR(16) NOT NULL,
    filing_date      DATE NOT NULL,
    report_date      DATE,
    items_json       JSONB,
    primary_doc_url  TEXT NOT NULL,
    risk_text_hash   CHAR(64),
    has_redflag_diff BOOLEAN DEFAULT FALSE,
    ingested_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_facts_quarterly (
    ticker                 VARCHAR(16) NOT NULL REFERENCES securities(ticker),
    fiscal_period_end      DATE NOT NULL,
    fiscal_year            SMALLINT NOT NULL,
    fiscal_quarter         SMALLINT NOT NULL CHECK (fiscal_quarter BETWEEN 1 AND 4),
    accession_no           VARCHAR(25) REFERENCES sec_filings(accession_no),
    revenue                BIGINT,
    gross_profit           BIGINT,
    operating_income       BIGINT,
    net_income             BIGINT,
    free_cash_flow         BIGINT,
    sbc_expense            BIGINT,
    diluted_shares         BIGINT,
    eps_diluted            NUMERIC(12, 4),
    revenue_yoy_pct        NUMERIC(8, 2),
    rev_yoy_accel_3q       BOOLEAN,
    gross_margin_pct       NUMERIC(6, 2),
    fcf_margin_pct         NUMERIC(6, 2),
    sbc_pct_revenue        NUMERIC(6, 2),
    roic_pct               NUMERIC(8, 2),
    net_debt_to_ebitda     NUMERIC(8, 2),
    ttm_fcf_per_share      NUMERIC(12, 4),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (ticker, fiscal_period_end)
);

-- 4. SEC Form 4 高管交易（過濾 10b5-1 例行減持）
CREATE TABLE IF NOT EXISTS insider_transactions (
    id                BIGSERIAL PRIMARY KEY,
    accession_no      VARCHAR(25) NOT NULL,
    ticker            VARCHAR(16) NOT NULL REFERENCES securities(ticker),
    insider_name      TEXT NOT NULL,
    insider_role      VARCHAR(128),
    transaction_code  CHAR(1) NOT NULL,
    is_10b5_1         BOOLEAN NOT NULL DEFAULT FALSE,
    shares            NUMERIC(16, 2) NOT NULL,
    price_usd         NUMERIC(12, 4),
    total_value_usd   NUMERIC(16, 2) NOT NULL,
    trade_date        DATE NOT NULL,
    filing_date       DATE NOT NULL,
    sec_url           TEXT NOT NULL,
    UNIQUE (accession_no, insider_name, trade_date, transaction_code, shares)
);

-- 5. FINRA 官方淡倉 & SEC 13F（強制記錄滯後日數）
CREATE TABLE IF NOT EXISTS short_interest_finra (
    ticker            VARCHAR(16) NOT NULL REFERENCES securities(ticker),
    settlement_date   DATE NOT NULL,
    published_at      DATE NOT NULL,
    short_shares      BIGINT NOT NULL,
    days_to_cover     NUMERIC(8, 2),
    short_pct_float   NUMERIC(6, 2),
    PRIMARY KEY (ticker, settlement_date)
);

-- 6. 統一催化劑日曆（UTC 儲存，前端轉 HKT）
CREATE TABLE IF NOT EXISTS catalyst_events (
    id                BIGSERIAL PRIMARY KEY,
    scope             VARCHAR(16) NOT NULL,
    ticker            VARCHAR(16) REFERENCES securities(ticker),
    event_type        VARCHAR(32) NOT NULL,
    title_zh          TEXT NOT NULL,
    event_time_utc    TIMESTAMPTZ NOT NULL,
    impact_level      SMALLINT NOT NULL DEFAULT 2,
    source_name       VARCHAR(64) NOT NULL,
    source_url        TEXT
);

-- 7. 港人專屬：30% 股息稅 & 愛爾蘭 UCITS 對照表
CREATE TABLE IF NOT EXISTS hk_ucits_mirrors (
    us_ticker         VARCHAR(16) PRIMARY KEY,
    us_name           TEXT NOT NULL,
    us_ter_pct        NUMERIC(5, 3) NOT NULL,
    us_div_yield_pct  NUMERIC(5, 2) NOT NULL,
    ucits_ticker      VARCHAR(24) NOT NULL,
    ucits_exchange    VARCHAR(24) NOT NULL,
    ucits_ter_pct     NUMERIC(5, 3) NOT NULL,
    ucits_acc_dist    VARCHAR(16) NOT NULL,
    category_zh       VARCHAR(64) NOT NULL,
    notes_zh          TEXT,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. 個股 6 軸雷達評分卡（Phase 1 啟用 3 軸，Phase 2 無縫點亮 6 軸）
CREATE TABLE IF NOT EXISTS stock_scorecards_daily (
    ticker            VARCHAR(16) NOT NULL REFERENCES securities(ticker),
    as_of_date        DATE NOT NULL,
    data_phase        SMALLINT NOT NULL DEFAULT 1,
    axes_json         JSONB NOT NULL,
    bull_points_json  JSONB NOT NULL,
    bear_points_json  JSONB NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (ticker, as_of_date)
);

-- 9. 事件快取 LLM 敘事（每事件只生成一次，控本兼合規引用）
CREATE TABLE IF NOT EXISTS ai_narratives_cache (
    id                BIGSERIAL PRIMARY KEY,
    narrative_type    VARCHAR(32) NOT NULL,
    entity_key        VARCHAR(32) NOT NULL,
    event_id          VARCHAR(64) NOT NULL,
    lang              VARCHAR(12) NOT NULL DEFAULT 'zh-HK',
    prompt_version    VARCHAR(16) NOT NULL DEFAULT 'v1',
    content_json      JSONB NOT NULL,
    citations_json    JSONB NOT NULL,
    model_used        VARCHAR(48) NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (narrative_type, entity_key, event_id, lang, prompt_version)
);

-- 10. 【預留表】Phase 2 接入 Tiingo ($250/月) 即插即用
CREATE TABLE IF NOT EXISTS daily_ohlcv_p2 (
    ticker            VARCHAR(16) NOT NULL REFERENCES securities(ticker),
    trade_date        DATE NOT NULL,
    adj_open          NUMERIC(14, 4) NOT NULL,
    adj_high          NUMERIC(14, 4) NOT NULL,
    adj_low           NUMERIC(14, 4) NOT NULL,
    adj_close         NUMERIC(14, 4) NOT NULL,
    volume            BIGINT NOT NULL,
    PRIMARY KEY (ticker, trade_date)
);

CREATE TABLE IF NOT EXISTS market_breadth_daily_p2 (
    trade_date        DATE PRIMARY KEY,
    sp500_above_50d   NUMERIC(5, 2),
    sp500_above_200d  NUMERIC(5, 2),
    new_highs_52w     INTEGER,
    new_lows_52w      INTEGER,
    mcclellan_osc     NUMERIC(8, 2),
    hyg_lqd_ratio     NUMERIC(8, 4),
    regime_score      SMALLINT
);
