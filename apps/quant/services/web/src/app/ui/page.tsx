import type { Metadata } from "next";
import { Badge } from "@thecontraction/ui-components/badge";
import { Button } from "@thecontraction/ui-components/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Kbd } from "@thecontraction/ui-components/kbd";
import { Select } from "@thecontraction/ui-components/select";
import { Separator } from "@thecontraction/ui-components/separator";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { Spinner } from "@thecontraction/ui-components/spinner";
import { Stat } from "@thecontraction/ui-components/stat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@thecontraction/ui-components/table";
import { Textarea } from "@thecontraction/ui-components/textarea";
import { DialogDemo } from "./dialog-demo";

export const metadata: Metadata = {
  title: "Components",
};

// Illustrative values only, to show numeric table formatting.
const sampleChain = [
  { strike: 580, bid: 12.45, ask: 12.6, iv: 0.162, delta: 0.62 },
  { strike: 585, bid: 9.1, ask: 9.22, iv: 0.155, delta: 0.53 },
  { strike: 590, bid: 6.3, ask: 6.41, iv: 0.149, delta: 0.43 },
  { strike: 595, bid: 4.05, ask: 4.14, iv: 0.144, delta: 0.33 },
];

export default function ComponentsPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Components</h1>
        <p className="text-fg-muted">
          The shared UI primitives in <code className="font-mono text-sm text-fg">@thecontraction/ui-components</code> (<code className="font-mono text-sm text-fg">packages/ui-components</code>).
        </p>
      </header>

      <Section title="Button">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" variant="outline" aria-label="Add">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </Button>
          <Button loading>Running</Button>
          <Button disabled variant="secondary">
            Disabled
          </Button>
        </div>
      </Section>

      <Section title="Badge">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Neutral</Badge>
          <Badge variant="accent">Accent</Badge>
          <Badge variant="positive">Filled</Badge>
          <Badge variant="negative">Rejected</Badge>
          <Badge variant="warning">Pending</Badge>
        </div>
      </Section>

      <Section title="Form controls">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Underlying" htmlFor="underlying" hint="Ticker symbol">
            <Input id="underlying" placeholder="SPY" aria-describedby="underlying-message" />
          </Field>
          <Field label="Days to expiry" htmlFor="dte" error="Must be between 1 and 365">
            <Input id="dte" type="number" defaultValue={400} aria-invalid aria-describedby="dte-message" />
          </Field>
          <Field label="Strategy" htmlFor="strategy">
            <Select id="strategy" defaultValue="iron-condor">
              <option value="iron-condor">Iron condor</option>
              <option value="covered-call">Covered call</option>
              <option value="put-credit-spread">Put credit spread</option>
              <option value="long-straddle">Long straddle</option>
            </Select>
          </Field>
          <Field label="Disabled" htmlFor="disabled">
            <Input id="disabled" placeholder="Unavailable" disabled />
          </Field>
          <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
            <Textarea id="notes" placeholder="Hypothesis, entry/exit rules, anything worth remembering…" />
          </Field>
        </div>
      </Section>

      <Section title="Stat">
        <Card>
          <CardContent className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <Stat label="Total return" value="18.4%" delta="+2.1%" trend="up" />
            <Stat label="Sharpe" value="1.32" delta="−0.08" trend="down" />
            <Stat label="Max drawdown" value="−9.7%" />
            <Stat label="Win rate" value="64%" delta="0.0%" />
          </CardContent>
        </Card>
      </Section>

      <Section title="Table">
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contract</TableHead>
                <TableHead numeric>Strike</TableHead>
                <TableHead numeric>Bid</TableHead>
                <TableHead numeric>Ask</TableHead>
                <TableHead numeric>IV</TableHead>
                <TableHead numeric>Delta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sampleChain.map((row) => (
                <TableRow key={row.strike}>
                  <TableCell className="font-mono text-fg-muted">SPY C{row.strike}</TableCell>
                  <TableCell numeric>{row.strike.toFixed(2)}</TableCell>
                  <TableCell numeric>{row.bid.toFixed(2)}</TableCell>
                  <TableCell numeric>{row.ask.toFixed(2)}</TableCell>
                  <TableCell numeric>{(row.iv * 100).toFixed(1)}%</TableCell>
                  <TableCell numeric>{row.delta.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Section>

      <Section title="Card & Dialog">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Iron condor · 45 DTE</CardTitle>
              <CardDescription>Short 16Δ wings, managed at 50% of max profit.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Badge variant="positive">Completed</Badge>
                <Badge>1,284 trades</Badge>
              </div>
            </CardContent>
            <CardFooter className="justify-end">
              <Button size="sm" variant="ghost">
                Details
              </Button>
              <Button size="sm" variant="secondary">
                Re-run
              </Button>
            </CardFooter>
          </Card>
          <Card className="flex items-center justify-center p-8">
            <DialogDemo />
          </Card>
        </div>
      </Section>

      <Section title="Feedback & misc">
        <div className="flex flex-wrap items-center gap-6">
          <Spinner className="text-accent" />
          <div className="flex w-64 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Separator orientation="vertical" className="h-8 self-auto" />
          <span className="flex items-center gap-1 text-sm text-fg-muted">
            Search <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-mono text-xs tracking-wider text-fg-subtle uppercase">{title}</h2>
      {children}
    </section>
  );
}
