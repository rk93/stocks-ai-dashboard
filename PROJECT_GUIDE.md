# Project guide: our stock research notebook

A plain-English guide for curious readers. Examples use pretend money and are explanations, not trade instructions.

## The big picture

### What are we making?

Think of this project as a science notebook for stock-market ideas. It collects price information, checks a set of rules, and writes down what happened. The dashboard is the easy-to-read cover of that notebook.

### What is a stock?

A stock is a tiny ownership piece of a company. Its price can rise or fall. We study patterns in prices, but patterns are clues, not promises.

### What is a recommendation here?

It is a setup worth investigating because it matches some rules. WATCH means keep an eye on it. ENTRY TRIGGERED means the strategy’s entry rules matched at that observation time. Neither means the trade is guaranteed to win.

### What does an 80 score mean?

Imagine a checklist with points. A higher signal score means more of that strategy’s checks matched. It does not mean an 80% chance of winning. Different strategies use different checklists, so their scores are not directly comparable probabilities.

### What have we proved?

We have working research and demo-order preparation tools. The published experiments have not established a reliable profitable strategy. Some results are negative and some samples are too small. We keep those results visible instead of hiding them.

## Three different ways to test an idea

### 1. Backtest: practise with yesterday’s story

A backtest asks, “What might our rules have done using old prices?” It is like replaying an old football match. It helps find mistakes, but knowing the old story can accidentally make a rule look better than it is.

### 2. Local paper trading: a pretend-money notebook

The program watches new observations and records pretend buys and sells in its own files. The Paper results page shows these local simulated portfolios. It is not a statement from eToro.

### 3. eToro demo: practise through a broker

A broker is a service that accepts orders. A demo account uses virtual money. Our demo client has a guarded order path that needs matching approval. Seeing an order submission is not enough: we must read the broker’s fill and position records to confirm what happened.

### What the website does

The public website displays published research. It does not contain trading credentials or submit trades. The separate Python order engine can submit an approved demo order when configured. The dashboard itself does not turn on unattended trading.

## Follow one idea through the code

### Step 1 · Collect the ingredients

Python scripts request market data and save observations. A timestamp says when information was available. Old information is labelled old; publishing a page again does not make its prices fresh.

### Step 2 · Measure the ingredients

Feature code turns price bars into measurements: trend, volume, volatility and distance from VWAP. Point-in-time checks try to use only information that was already available at the decision time.

### Step 3 · Check a strategy

V1, V2, V3 and V4 are different versions of rule sets. They compare measurements with their rules and record a decision, a score and reasons. V4 adds strict checks for market trend, stock strength, volume, timing and risk.

### Step 4 · Check the safety limits

Risk code checks planned position size, exposure, open positions and session loss limits. A missing or invalid input should stop an order. A stop-loss is a requested exit level; it cannot guarantee the final loss when prices jump.

### Step 5 · Make a ticket

A ticket is like an order form: which stock, which direction, how much, the stop and the target. It is not a trade. The current approved-ticket route requires a matching, expiring approval and separate execution settings.

### Step 6 · Ask the demo broker, then check

The engine sends the allowed demo request and records its identifiers. An order may be accepted, pending, filled or rejected. Reconciliation compares our records with the broker. An uncertain response must not be treated as permission to send the same order again.

### Step 7 · Publish a safe summary

A builder copies approved website files and selected research fields into the public mirror. Account identifiers, credentials and private balances are excluded. Your browser reads these summaries to draw the pages.

## Which files do which jobs?

### Strategy recipes

day_opportunities.py contains the original V1 scorer. strategy_v2.py and strategy_v3.py contain the later rule sets. strategy_v4.py uses the registered research/v4_config.json rules. A version is a named recipe, not proof it is better.

### Measurements and the market clock

quant_features.py calculates point-in-time measurements. market_sessions.py checks actual stock-exchange sessions, including holidays and early closes. the broker candle adapter converts supported broker candles into the expected table format.

### Historical experiments

backtest_engine.py handles the original replay. v4_replay.py and quant_execution.py compare experiments with modelled fills, slippage, stops, costs and portfolio limits. Historical outputs are kept separate from new experiments.

### Pretend trading and forward observations

paper_trader.py maintains local paper portfolios. quant_forward.py collects a separate prospective experiment: observations gathered after its rules were registered, rather than invented from old data.

### Talking to eToro

the demo API client module handles the allowed API requests. the broker instrument mapper maps a ticker to the broker’s instrument number. the position sizing module plans quantities. the entry risk module checks entry limits.

### Order forms, approvals and records

the demo ticket command prepares tickets. the approved-order engine handles approved demo submissions. the approval module tracks expiring, single-use approvals. the trade journal module checks the append-only journal. the session loss tracker tracks session loss observations. the broker reconciliation module compares position records.

### Scanning without trading

v4_signal_scan.py reads data and checks signals. v4_scan_log.py records read-only scan summaries. A successful workflow can still have skipped the actual scan, so we check its steps and artifacts.

### The website

index.html is Recommendations. results.html is Backtests. performance.html is Paper results. guide.html is this guide. assets/research.mjs loads and filters data; assets/research.css controls appearance. workspace.html keeps the advanced portfolio tools.

### Publishing and checking

scripts/build_public_dashboard.py creates the public mirror using allowlists. The tests folder contains automated checks. The .github/workflows folder describes GitHub Actions jobs that test, refresh or publish the project. These are different jobs, not one magic “everything is current” button.

## How to read the numbers

### Return

Start with £100 and finish with £105: the return is +5%. Finish with £95: it is −5%. A trade return and a whole-portfolio return measure different things.

### R and expectancy

R is the planned risk on one trade. If a stop would lose £10, that planned risk is 1R. Expectancy is the average result per trade. −0.10R means an average £1 loss per £10 of planned risk. Actual losses can exceed planned risk.

### Win rate and profit factor

Win rate counts how often trades won. It does not tell you how big the wins and losses were. Profit factor is total winning amounts divided by total losing amounts. Below 1 means losses were larger overall in that sample.

### Drawdown

Drawdown is the fall from an earlier high to a later low. Think of a hill followed by a dip. It describes the rough ride, not just the ending result.

### Small samples and uncertainty

Winning three practice games does not prove you will win the next hundred. More trades, different market conditions and genuinely new observations help us judge an idea. Even then, there is no guaranteed future return.

### Why old results do not change every day

A frozen backtest is a saved experiment. We keep its dates and assumptions so comparisons stay honest. New snapshots can be saved separately. A recent page-publication time can sit above an old market-data period.

## Technical word finder

### Algorithm

A list of instructions. Like a recipe, it says what to do next.

### Strategy

The trading recipe: rules for when to enter, exit and control risk.

### Signal

A recorded clue or decision from a strategy. It is not automatically an order.

### Confidence / signal score

Points for matching rules. Here it is not a calibrated chance of making money.

### Calibration

Checking whether stated probabilities match real frequencies. A true 70% prediction should be right about 70 times out of 100 comparable cases over a suitable sample.

### Ticker / symbol

A stock’s short label, such as AAPL. The broker may use a separate instrument ID.

### Instrument

Something that can be traded, such as a stock or an ETF.

### ETF

Exchange-traded fund: a basket of investments traded like a stock.

### Broker

The service that receives trading orders and reports their status.

### Order / ticket / fill

A ticket is our plan; an order is the broker request; a fill is an execution at a reported price and quantity.

### Position

An investment you currently hold. Open means still held; closed means exited.

### Long / short / leverage

Long benefits from a price rise; short benefits from a fall. Leverage increases exposure relative to money committed and can magnify losses. This demo path fixes leverage at 1.

### Portfolio / equity / cash

A portfolio is the collection of holdings. Equity is its total marked value including cash and gains or losses. Cash is the money not invested; cash and equity are not interchangeable.

### Cost basis

What you paid for a holding, adjusted for relevant recorded costs and events.

### Realised / unrealised P&L

Profit and loss (P&L) after an exit is realised. A gain or loss on something still held is unrealised and can change.

### Return / expectancy / profit factor

Return measures change relative to starting value; expectancy averages trade outcomes; profit factor compares total wins with total losses. They answer different questions.

### Win rate / sample size

Win rate is the fraction of resolved trades that won. Sample size is how many observations we have.

### Stop-loss / take-profit / target

Requested exit levels for limiting a loss or taking a gain. They are plans, not guarantees of exact execution prices.

### R / reward-to-risk

R is planned risk. A 2R target seeks twice the planned loss amount; it does not guarantee that reward.

### Exposure / position sizing

Exposure is how much is committed or sensitive to the market. Position sizing decides how large a trade can be.

### Drawdown / volatility

Drawdown measures a drop from a previous high. Volatility measures how much prices move around.

### Candle / bar / OHLCV

A candle summarises a time period. OHLCV means opening price, highest price, lowest price, closing price and volume traded.

### Volume / liquidity / dollar volume

Volume counts how much traded. Dollar volume includes price. Liquidity describes how easily something can be traded without greatly moving its price.

### VWAP

Volume-weighted average price: an average price that gives more weight to periods with more trading. Like weighting a class average by how many pupils took each test.

### Moving average / MA / SMA / EMA

An average over recent prices smooths bumps. SMA weights those prices equally; EMA puts more weight on recent prices.

### ATR

Average true range: a recent measure of price movement that also considers gaps. It helps estimate how wide a stop might need to be.

### RSI

Relative strength index: an indicator of the balance of recent upward and downward price moves. It is not a promise that prices must reverse.

### MACD

Moving average convergence divergence: compares moving averages to describe changing momentum.

### Momentum / relative strength

Momentum describes recent price movement. Relative strength here compares a stock’s return with a benchmark’s return; it is different from RSI.

### Opening range / breakout

The opening range is a defined early-session high-to-low zone. A breakout moves beyond a boundary under the strategy’s confirmation rules.

### RVOL / time-normalized volume

Relative volume compares recent activity with a reference. Time-normalized volume compares similar clock times in earlier sessions, rather than treating a busy opening minute like lunchtime.

### Gap / spread / slippage

A gap is a jump between price observations. Spread is the difference between buy and sell quotes. Slippage is the difference between the expected and executed price.

### Bid / ask

Bid is a quoted buying price; ask is a quoted selling price. A market buyer commonly pays the ask, subject to actual execution.

### Commission / basis point

Commission is a trading fee. One basis point, or bp, is 0.01 percentage point. Ten bps is 0.10%.

### Benchmark / SPY / QQQ

A benchmark is a comparison reference. SPY and QQQ are ETFs tracking different large US stock indexes; they do not have the same holdings or exposure as our strategies.

### Market regime / bull / risk-off

A regime is a label for market conditions. Bull suggests upward-trending conditions. Risk-off is the strategy’s defensive label, not a prediction that every price will fall.

### Session / NYSE / Nasdaq / UTC

A session is an exchange’s trading period. NYSE and Nasdaq are US exchanges. UTC is a standard clock; New York and London clocks change with daylight saving.

### Backtest / replay / forward test

A backtest or replay uses old observations. A forward test records what happens after the experiment begins. These are different evidence sources.

### Point-in-time / look-ahead bias

Point-in-time means using only information available then. Look-ahead bias means accidentally using tomorrow’s answer to make yesterday’s decision.

### Overfitting / out-of-sample

Overfitting means making rules fit old examples too closely. Out-of-sample data was not used to choose those rules. Repeatedly inspecting a test period weakens that independence.

### Development / validation / prospective

Development is where ideas are built. Validation checks them on another defined period. Prospective observations are gathered after a protocol is registered.

### Confidence interval / bootstrap

A confidence interval describes statistical uncertainty under assumptions; it is not a guarantee. A bootstrap estimates variability by resampling the recorded observations.

### Correlation / Sharpe / Sortino

Correlation describes how things move together. Sharpe compares excess return with variability; Sortino focuses on downside variability. Tiny samples can make these ratios misleading.

### Snapshot / stale / timestamp

A snapshot is a saved view. Stale means it is too old for its intended use. A timestamp says when something happened; publication time and quote time are different.

### Reconciliation / pending / idempotency

Reconciliation checks our notebook against the broker. Pending means not finished. Idempotency protection tries to prevent the same intended order being sent twice.

### Kill switch / fail closed

A kill switch stops new submissions. Fail closed means refuse the action when a required check cannot be completed.

### API / GET / POST

An application programming interface is a service’s message doorway. GET asks for information. POST sends a request that may change something, such as placing an order.

### API key / secret / vault

A key is a credential used for service access. A secret must stay private. A vault is a place to store credentials securely; the public website does not receive them.

### Python / JavaScript / HTML / CSS

Python runs the analysis. JavaScript makes browser controls work. HTML gives pages structure. CSS controls their appearance.

### Variable / function / class / dataclass

A variable is a named value. A function is a reusable recipe. A class is a blueprint for an object. A dataclass is a convenient Python blueprint for structured records.

### JSON / CSV / schema

JSON stores named fields and lists. CSV stores rows like a spreadsheet. A schema describes the structure and types those records should have.

### Frontend / backend / static site

The frontend is what the browser shows. Backend code prepares data or handles service requests. A static site serves saved files; it is not itself a running trading engine.

### Repository / Git / commit / branch / PR / merge

A repository is the project’s tracked folder. Git keeps its history. A commit is a saved change, a branch is a line of work, and a pull request (PR) proposes changes. Merging adds approved changes to the target branch.

### GitHub Actions / workflow / CI / deployment

Actions runs automated workflows. Continuous integration (CI) checks changes. Deployment publishes a version. A green job may have skipped work, so read its steps.

### Test / fixture / mock / regression

A test checks behaviour. A fixture is prepared example data. A mock pretends to be an external service. A regression is something working before that breaks after a change.

### Log / append-only / hash chain

A log is a journal. Append-only means add new entries instead of rewriting old ones. A hash chain links entries with calculated fingerprints so changes can be detected. It does not prove a broker executed a trade.

### Cache / timeout / retry / offline

A cache saves copies to speed loading. A timeout stops waiting too long. Retry asks again. Offline means the connection is unavailable; missing data should not turn into invented zero returns.

### Allowlist / sanitization / public mirror

An allowlist names what may be published. Sanitization removes fields we should not expose. The public mirror is the safe website copy, not the private trading workspace.

### FX / GBP / USD / GBX / FIFO

FX means currency exchange. GBP is pounds, USD is dollars, and GBX is pence. FIFO means first in, first out: matching sold shares to the oldest purchase lots for accounting.

### Options / call / put / implied volatility

Options are contracts with defined rights. A call gives a right to buy and a put a right to sell under its terms. Implied volatility is a model-derived measure of uncertainty from option prices. The advanced research tools are not promises of safe option trades.
