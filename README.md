## Log Summarizer

Production-ready daily log summarizer that parses recent log files, generates an HTML report, and emails it to configured recipients.

### Features
- Scheduled daily runs with timezone support and persisted state
- Streaming log processing to avoid blocking the event loop
- Severity scoring and per-service analytics
- HTML report output saved locally
- Email delivery with verification and retry/backoff
- Structured JSON logging with adjustable log levels

### Quick Start

1. Install dependencies:
```
npm install
```

2. Configure environment variables (see Configuration):
Create a `.env` file or set environment variables in your shell.

3. Run once:
```
npm run run-once
```

4. Run the scheduler:
```
npm start
```

### Project Flow

```mermaid
flowchart TD
  A["Scheduler tick (interval)"] --> B{"Time matches<br/>REPORT_TIME in REPORT_TIMEZONE?"}
  B -- "No" --> A
  B -- "Yes" --> C["Load state (output/state.json)"]
  C --> D{"Already ran today?"}
  D -- "Yes" --> A
  D -- "No" --> E["Scan logs directory for .log files"]
  E --> F["Stream log lines"]
  F --> G["Parse line -> event (level, timestamp, message)"]
  G --> H{"Within report window?"}
  H -- "No" --> F
  H -- "Yes" --> I["Aggregate counts & severity"]
  I --> J["Generate HTML report"]
  J --> K["Write report to output/"]
  K --> L["Send email with retries"]
  L --> M["Persist state (last run date/status)"]
```

### Configuration

Configuration is resolved in the following order:
1. Environment variables
2. `src/config/config.json` (optional defaults for local runs)
3. Built-in defaults

#### Required
- `EMAIL_USER` Gmail/SMTP username
- `EMAIL_PASS` Gmail app password or SMTP password
- `RECIPIENTS` Comma-separated email list (example: `a@x.com,b@y.com`)
- `REPORT_TIME` Daily run time in `HH:mm` (24h), example: `09:00`

#### Optional
- `REPORT_TIMEZONE` IANA timezone, default is system time zone
- `LOGS_DIR` Logs folder (default `logs`)
- `OUTPUT_DIR` Report output folder (default `output`)
- `STATE_PATH` Scheduler state file (default `output/state.json`)
- `REPORT_WINDOW_HOURS` Filter window, default `24`
- `SCHEDULE_CHECK_MS` Scheduler check interval in ms, default `5000`
- `LOG_LEVEL` `debug` | `info` | `warn` | `error` (default `info`)

#### Email options
- `EMAIL_FROM` From address (defaults to `EMAIL_USER`)
- `EMAIL_SERVICE` Email service name (default `gmail`)
- `SMTP_HOST` SMTP host (if not using service)
- `SMTP_PORT` SMTP port (default `587`)
- `SMTP_SECURE` `true` for TLS (default `false` unless port `465`)
- `EMAIL_RETRIES` Retry count (default `2`)
- `EMAIL_RETRY_DELAY_MS` Base retry delay in ms (default `1000`)

#### Example `.env`
```
EMAIL_USER=yourname@gmail.com
EMAIL_PASS=your-app-password
RECIPIENTS=you@company.com,team@company.com
REPORT_TIME=09:00
REPORT_TIMEZONE=Asia/Calcutta
LOGS_DIR=logs
OUTPUT_DIR=output
LOG_LEVEL=info
```

### Local config defaults (`src/config/config.json`)

This file is optional and can provide defaults for local runs. Environment variables always override JSON values.

Example:
```
{
  "runTime": "09:00",
  "timeZone": "Asia/Calcutta",
  "logsDirectory": "./logs",
  "outputDirectory": "./output",
  "email": {
    "recipients": ["team@company.com"]
  }
}
```

### Log format

Expected log line format:
```
YYYY-MM-DD HH:mm:ss LEVEL Message
```
Example:
```
2026-03-12 10:05:00 ERROR Database connection failed
```

Supported levels: `ERROR`, `WARNING`, `INFO`, `SUCCESS`

### Outputs

- HTML report saved under `output/` with a timestamped filename
- Scheduler state stored at `output/state.json`
- Email report delivered to `RECIPIENTS`

### Troubleshooting

- If the scheduler doesn’t run, set `REPORT_TIME` to the next minute and restart.
- Ensure no env override conflicts with `config.json` (`REPORT_TIME`, `REPORT_TIMEZONE`).
- Check `output/state.json` to confirm the last run date and status.
- Set `LOG_LEVEL=debug` for more detailed logs.

### Scripts

- `npm start` Start the scheduler
- `npm run run-once` Run a single summarization job
- `npm test` Run tests
