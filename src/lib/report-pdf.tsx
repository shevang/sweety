import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  Canvas,
  Circle,
  Document,
  Font,
  Image,
  Line,
  Page,
  Path,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { dailyAverages } from "./daily-averages";
import { formatAge, formatPatientNumber, type Patient } from "./people";
import { average, formatDate, slotLabel, SLOTS, type Reading } from "./readings";
import {
  formatRange,
  reportRange,
  REPORTS,
  reportStats,
  type ReportChoice,
} from "./reports";

const asset = (name: string) => path.join(process.cwd(), "assets", "pdf", name);
const fontFile = (file: string, weight: number) => asset(`${file}-${weight}-normal.woff`);

const LOGO = readFileSync(asset("logo.png"));

// Each letter comes from the first font that has it, so names in Hindi work too.
const FONTS = {
  Inter: "inter-latin",
  "Inter Extended": "inter-latin-ext",
  Devanagari: "noto-sans-devanagari-devanagari",
};
for (const [family, file] of Object.entries(FONTS)) {
  Font.register({
    family,
    fonts: [400, 600].map((fontWeight) => ({
      src: fontFile(file, fontWeight),
      fontWeight,
    })),
  });
}
// Never split words, unless one alone is too long for its line.
Font.registerHyphenationCallback((word) => word.match(/[^]{1,30}/gu) ?? [word]);

/** Letters that none of the fonts have would come out as other letters. */
const printable = (name: string) =>
  name.replace(/[^\u0000-\u024f\u0900-\u097f\u1e00-\u1eff\u200c\u200d\u2018-\u201d]+/g, "?");

// A PDF can't use the app's color tokens. Always the light ones, for printing.
const BRAND = "#ff6200";
const SOFT = "#fff3eb";
const INK = "#1c1917";
const QUIET = "#57534e";
const LINE = "#e7e5e4";

const styles = StyleSheet.create({
  page: {
    fontFamily: Object.keys(FONTS),
    fontSize: 8.5,
    color: INK,
    paddingHorizontal: 36,
    paddingTop: 28,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottom: `1.5 solid ${BRAND}`,
  },
  logo: { height: 54 },
  titles: { alignItems: "flex-end" },
  title: { fontSize: 15, fontWeight: 600 },
  subtitle: { marginTop: 4, fontSize: 9.5, color: QUIET },
  patient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 18,
    marginTop: 10,
    padding: "8 12",
    borderRadius: 8,
    backgroundColor: SOFT,
  },
  name: { flex: 1, fontSize: 11.5, fontWeight: 600, maxLines: 2, textOverflow: "ellipsis" },
  stats: { flexDirection: "row", gap: 8, marginTop: 8 },
  stat: { flex: 1, padding: "6 12", border: `1 solid ${LINE}`, borderRadius: 8 },
  statValue: { marginTop: 3, fontSize: 14, fontWeight: 600 },
  small: { fontSize: 8, fontWeight: 400, color: QUIET },
  chart: { marginTop: 8, padding: "8 12 6", border: `1 solid ${LINE}`, borderRadius: 8 },
  chartTitle: { fontSize: 9.5, fontWeight: 600 },
  chartLabel: { position: "absolute", fontSize: 7, color: QUIET },
  tableHeader: {
    flexDirection: "row",
    padding: "4.5 12",
    borderRadius: 5,
    backgroundColor: SOFT,
    fontSize: 8,
    fontWeight: 600,
  },
  dayRow: {
    flexDirection: "row",
    padding: "6 12",
    borderBottom: `0.5 solid ${LINE}`,
    fontSize: 9.5,
  },
  firstCell: { flex: 1.25 },
  cell: { flex: 1, textAlign: "right" },
  bold: { fontWeight: 600 },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 18,
    fontSize: 7.5,
    color: QUIET,
  },
  footerText: { flex: 1, maxLines: 1, textOverflow: "ellipsis" },
});

type Report = {
  patient: Patient;
  choice: ReportChoice;
  today: string;
  /** At least one, newest day first. */
  readings: Reading[];
};

/** A report as a PDF file. */
export function reportPdf(report: Report) {
  return renderToBuffer(<ReportDocument {...report} />);
}

/** "sweety-report-SW-1001-2026-12-01-to-2026-12-31.pdf". No names. */
export function reportFileName({ patient, choice, today }: Omit<Report, "readings">) {
  const { from, to } = reportRange(choice, today);
  const dates = from === to ? from : `${from}-to-${to}`;
  return `sweety-report-${formatPatientNumber(patient.patientNumber)}-${dates}.pdf`;
}

function ReportDocument({ patient, choice, today, readings }: Report) {
  const range = reportRange(choice, today);
  const name = printable(patient.name.normalize("NFC"));
  const patientId = `Patient ID ${formatPatientNumber(patient.patientNumber)}`;
  const madeOn = formatDate(today, { day: "numeric", month: "short", year: "numeric" });
  // On every page, in case printed pages get mixed up.
  const footer = (
    <View fixed style={styles.footer}>
      <Text style={styles.footerText}>
        {patientId} · {name} · Values in mg/dl · Made on {madeOn}
      </Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
  const rows = choice.type === "daily" ? [] : tableRows(readings);
  const laterPages: string[][][] = [];
  for (let first = ROWS_ON_FIRST_PAGE; first < rows.length; first += ROWS_ON_LATER_PAGES) {
    laterPages.push(rows.slice(first, first + ROWS_ON_LATER_PAGES));
  }

  return (
    <Document title="Blood glucose report" creator="Sweety" producer="Sweety">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- a PDF image has no alt */}
          <Image src={{ data: LOGO, format: "png" }} style={styles.logo} />
          <View style={styles.titles}>
            <Text style={styles.title}>Blood glucose report</Text>
            <Text style={styles.subtitle}>
              {REPORTS.find(({ id }) => id === choice.type)!.label}: {formatRange(range)}
            </Text>
          </View>
        </View>
        <View style={styles.patient}>
          <Text style={styles.name}>{name}</Text>
          <Text>{patientId}</Text>
          <Text>{formatAge(patient.dateOfBirth, today)}</Text>
        </View>
        <View style={styles.stats}>
          {reportStats(readings).map(({ label, value, decimals = 0, unit }) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.small}>{label}</Text>
              <Text style={styles.statValue}>
                {value.toFixed(decimals)} <Text style={styles.small}>{unit}</Text>
              </Text>
            </View>
          ))}
        </View>
        {choice.type === "daily" ? (
          <DayReadings readings={readings} />
        ) : (
          <>
            <Chart {...range} readings={readings} />
            <ReadingsTable rows={rows.slice(0, ROWS_ON_FIRST_PAGE)} />
          </>
        )}
        {footer}
      </Page>
      {laterPages.map((pageRows, index) => (
        <Page key={index} size="A4" style={styles.page}>
          <ReadingsTable rows={pageRows} />
          {footer}
        </Page>
      ))}
    </Document>
  );
}

const CHART_WIDTH = 473;
const CHART_HEIGHT = 80;
const AXIS_WIDTH = 26;
const LABEL_WIDTH = 60;

function Chart(props: { from: string; to: string; readings: Reading[] }) {
  const { count, days, ticks, y, line, isAlone, labelFor } = dailyAverages(props);
  const down = (value: number) => (1 - y(value) / 100) * CHART_HEIGHT;
  const across = (index: number) => ((index + 0.5) / count) * CHART_WIDTH;

  return (
    <View style={styles.chart} wrap={false}>
      <Text style={styles.chartTitle}>
        Daily average <Text style={styles.small}>in mg/dl</Text>
      </Text>
      <View style={{ height: CHART_HEIGHT + 24, marginTop: 4 }}>
        {ticks.map((tick) => (
          <Text
            key={tick}
            style={[
              styles.chartLabel,
              { left: 0, top: down(tick) + 1.5, width: AXIS_WIDTH - 6, textAlign: "right" },
            ]}
          >
            {tick}
          </Text>
        ))}
        <Svg
          viewBox={`0 -6 ${CHART_WIDTH} ${CHART_HEIGHT + 12}`}
          style={{
            position: "absolute",
            left: AXIS_WIDTH,
            width: CHART_WIDTH,
            height: CHART_HEIGHT + 12,
          }}
        >
          {ticks.map((tick) => (
            <Line
              key={tick}
              x1={0}
              x2={CHART_WIDTH}
              y1={down(tick)}
              y2={down(tick)}
              stroke={LINE}
              strokeWidth={0.75}
            />
          ))}
          <Path
            d={line(CHART_WIDTH, CHART_HEIGHT)}
            fill="none"
            stroke={BRAND}
            strokeWidth={1.75}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {days.map(
            ({ date, summary }, index) =>
              summary &&
              isAlone(index) && (
                <Circle
                  key={date}
                  cx={across(index)}
                  cy={down(summary.average)}
                  r={2}
                  fill={BRAND}
                />
              ),
          )}
        </Svg>
        {days.map(({ date }, index) => {
          const label = labelFor(date, index);
          return (
            label && (
              <Text
                key={date}
                style={[
                  styles.chartLabel,
                  {
                    left: AXIS_WIDTH + across(index) - LABEL_WIDTH / 2,
                    top: CHART_HEIGHT + 13,
                    width: LABEL_WIDTH,
                    textAlign: "center",
                  },
                ]}
              >
                {label}
              </Text>
            )
          );
        })}
      </View>
    </View>
  );
}

/** The daily report's list. */
function DayReadings({ readings }: { readings: Reading[] }) {
  return (
    <View style={{ marginTop: 8 }}>
      <View style={styles.tableHeader}>
        <Text style={styles.firstCell}>Time</Text>
        <Text style={styles.cell}>Reading (mg/dl)</Text>
      </View>
      {readings.map(({ id, slot, value }) => (
        <View key={id} style={styles.dayRow}>
          <Text style={styles.firstCell}>{slotLabel(slot)}</Text>
          <Text style={[styles.cell, styles.bold]}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

// The first page has room for a whole month below the chart.
const ROWS_ON_FIRST_PAGE = 31;
const ROWS_ON_LATER_PAGES = 53;
const ROW_HEIGHT = 13.8;
const TABLE_PADDING = 12;

/** A row for every day with readings, oldest first: date, each slot, daily average. */
function tableRows(readings: Reading[]) {
  const byDate = [...Map.groupBy(readings, ({ date }) => date)].reverse();
  const year =
    byDate[0][0].slice(0, 4) === byDate.at(-1)![0].slice(0, 4) ? undefined : "numeric";

  return byDate.map(([date, taken]) => [
    formatDate(date, { weekday: "short", day: "numeric", month: "short", year }),
    ...SLOTS.map(({ id }) => String(taken.find(({ slot }) => slot === id)?.value ?? "–")),
    average(taken.map(({ value }) => value)).toFixed(1),
  ]);
}

/**
 * One page's rows. They are drawn straight onto the page: as elements, a few
 * years of them would keep the server busy for many seconds.
 */
function ReadingsTable({ rows }: { rows: string[][] }) {
  return (
    <View style={{ marginTop: 8 }}>
      <View style={styles.tableHeader}>
        <Text style={styles.firstCell}>Date</Text>
        {SLOTS.map(({ id, label }) => (
          <Text key={id} style={styles.cell}>
            {label}
          </Text>
        ))}
        <Text style={styles.cell}>Daily average</Text>
      </View>
      <Canvas
        style={{ height: rows.length * ROW_HEIGHT }}
        paint={(painter, width) => {
          // The same column widths as the headings above.
          const column =
            (width - 2 * TABLE_PADDING) / (styles.firstCell.flex + SLOTS.length + 1);
          const dateColumn = column * styles.firstCell.flex;
          const drawCell = (text: string, row: number, cell: number) =>
            painter.text(
              text,
              TABLE_PADDING + (cell ? dateColumn + (cell - 1) * column : 0),
              row * ROW_HEIGHT + 2,
              {
                width: cell ? column : dateColumn,
                align: cell ? "right" : "left",
                lineBreak: false,
              },
            );

          // One font after the other: every switch loads the font file again.
          painter.fontSize(8).fillColor(INK).font(fontFile(FONTS.Inter, 400));
          rows.forEach((cells, row) =>
            cells.slice(0, -1).forEach((text, cell) => drawCell(text, row, cell)),
          );
          painter.font(fontFile(FONTS.Inter, 600));
          rows.forEach((cells, row) => drawCell(cells.at(-1)!, row, cells.length - 1));

          rows.forEach((_, row) => {
            const bottom = (row + 1) * ROW_HEIGHT;
            painter.moveTo(0, bottom).lineTo(width, bottom);
          });
          painter.lineWidth(0.5).stroke(LINE);
          return null;
        }}
      />
    </View>
  );
}
