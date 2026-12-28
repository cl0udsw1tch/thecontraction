import { z } from "zod";

// An algorithm's parameters are described by the JSON Schema the backend derives from
// its parameters dataclass. The frontend builds both the form and its Zod validator from
// that schema, so a new algorithm, or a new parameter, needs no frontend changes.

export type JsonObject = Record<string, unknown>;

type JsonSchemaNode = {
  type?: string | string[];
  title?: string;
  description?: string;
  default?: unknown;
  enum?: unknown[];
  format?: string;
  $ref?: string;
  properties?: Record<string, JsonSchemaNode>;
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
  $defs?: Record<string, JsonSchemaNode>;
};

const jsonSchemaNodeSchema: z.ZodType<JsonSchemaNode> = z.looseObject({
  type: z.union([z.string(), z.array(z.string())]).optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  default: z.unknown().optional(),
  enum: z.array(z.unknown()).optional(),
  format: z.string().optional(),
  $ref: z.string().optional(),
  get properties() {
    return z.record(z.string(), jsonSchemaNodeSchema).optional();
  },
  get items() {
    return jsonSchemaNodeSchema.optional();
  },
  get anyOf() {
    return z.array(jsonSchemaNodeSchema).optional();
  },
  get $defs() {
    return z.record(z.string(), jsonSchemaNodeSchema).optional();
  },
});

export type FieldKind = "boolean" | "integer" | "number" | "string" | "enum" | "date" | "time" | "integer-list" | "json";

export type ParameterField = {
  kind: FieldKind;
  path: string[];
  label: string;
  description?: string;
  nullable: boolean;
  options?: string[];
};

export type ParameterSection = {
  key: string;
  title: string;
  description?: string;
  fields: ParameterField[];
};

/** Groups the schema into form sections: top-level scalars first, then one per nested object. */
export function describeParameters(rawSchema: unknown): ParameterSection[] {
  const root = jsonSchemaNodeSchema.parse(rawSchema);
  const defs = root.$defs ?? {};
  const resolve = (node: JsonSchemaNode): JsonSchemaNode => {
    const name = node.$ref?.replace("#/$defs/", "");
    return name && defs[name] ? defs[name] : node;
  };

  const general: ParameterField[] = [];
  const sections: ParameterSection[] = [];
  for (const [key, property] of Object.entries(root.properties ?? {})) {
    const node = resolve(property);
    if (node.type === "object" && node.properties) {
      sections.push({
        key,
        title: humanize(key),
        description: node.description,
        fields: Object.entries(node.properties).map(([name, child]) => describeField([key, name], resolve(child))),
      });
    } else {
      general.push(describeField([key], node));
    }
  }
  return general.length ? [{ key: "general", title: "General", fields: general }, ...sections] : sections;
}

function describeField(path: string[], node: JsonSchemaNode): ParameterField {
  const options = node.anyOf ?? [node];
  const nullable = options.some((option) => option.type === "null");
  const value = options.find((option) => option.type !== "null") ?? node;
  return {
    kind: fieldKind(value),
    path,
    label: node.title ?? humanize(path.at(-1) ?? ""),
    description: node.description,
    nullable,
    options: value.enum?.map(String),
  };
}

function fieldKind(node: JsonSchemaNode): FieldKind {
  if (node.enum) return "enum";
  switch (node.type) {
    case "boolean":
    case "integer":
    case "number":
      return node.type;
    case "string":
      return node.format === "date" ? "date" : node.format === "time" ? "time" : "string";
    case "array":
      return node.items?.type === "integer" ? "integer-list" : "json";
    default:
      return "json";
  }
}

/** A Zod validator equivalent to the backend's schema. */
export function parametersValidator(rawSchema: unknown): z.ZodType<JsonObject> {
  // Pydantic accepts a naive "09:30"; JSON Schema's `time` format demands a UTC offset.
  const schema = JSON.parse(JSON.stringify(rawSchema), (_, value: unknown) =>
    isObject(value) && value.format === "time"
      ? { ...value, format: undefined, pattern: "^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\\d)?$" }
      : value,
  );
  return z.fromJSONSchema(schema) as z.ZodType<JsonObject>;
}

/** Validation messages keyed by dotted parameter path. */
export function issuesByPath(error: z.ZodError | undefined): Record<string, string> {
  const issues: Record<string, string> = {};
  for (const issue of error?.issues ?? []) {
    // The only pattern in play is the time one injected above; its raw regex message is unreadable.
    const message = issue.code === "invalid_format" && issue.format === "regex" ? "Use HH:MM" : issue.message;
    issues[issue.path.join(".")] ??= message;
  }
  return issues;
}

export function getAt(source: JsonObject, path: string[]): unknown {
  return path.reduce<unknown>((node, key) => (isObject(node) ? node[key] : undefined), source);
}

export function setAt(source: JsonObject, path: string[], value: unknown): JsonObject {
  const [key, ...rest] = path;
  if (key === undefined) return source;
  const child = isObject(source[key]) ? (source[key] as JsonObject) : {};
  return { ...source, [key]: rest.length ? setAt(child, rest, value) : value };
}

export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function humanize(key: string): string {
  const words = key.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
