import type { Block, ContentBlock, Statement } from "@thecontraction/paper-contracts";
import type { ReactNode } from "react";
import { nodeProps } from "./node-element";
import type { PaperInfo } from "./paper-info";
import { Maths, Text } from "./text";

export function Blocks({ blocks, info }: { blocks: Block[]; info: PaperInfo }) {
  return blocks.map((block) =>
    "blocks" in block ? <StatementView key={block.id} statement={block} info={info} /> : <ContentBlockView key={block.id} block={block} info={info} />,
  );
}

interface ContentBlockProps {
  block: ContentBlock;
  info: PaperInfo;
  /** Put at the start and end of the text; only paragraphs have a place for them. */
  before?: ReactNode;
  after?: ReactNode;
}

function ContentBlockView({ block, info, before, after }: ContentBlockProps) {
  const props = nodeProps(block.id);
  switch (block.type) {
    case "paragraph":
      return (
        <p {...props}>
          {before}
          <Text content={block.content} info={info} />
          {after}
        </p>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List {...props}>
          {block.items.map((item, index) => (
            <li key={index}>
              <Text content={item} info={info} />
            </li>
          ))}
        </List>
      );
    }
    case "equation":
      return (
        <div {...props} className="paper-equation">
          <Maths tex={block.tex} display />
          {block.numbered && <span>{info.labels.get(block.id)}</span>}
        </div>
      );
    case "figure":
      return (
        <figure {...props}>
          <FigureImage file={block.file} width={block.width} alt={info.labels.get(block.id) ?? ""} info={info} />
          <Caption block={block} info={info} />
        </figure>
      );
    case "table": {
      const [header, ...rows] = block.rows;
      return (
        <figure {...props}>
          <Caption block={block} info={info} />
          <div className="paper-table">
            <table>
              <thead>
                <tr>
                  {header?.map((cell, index) => (
                    <th key={index} scope="col">
                      <Text content={cell} info={info} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, index) => (
                      <td key={index}>
                        <Text content={cell} info={info} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      );
    }
    case "rawTex":
      // KaTeX only does maths, so other TeX is shown as its source
      return (
        <pre {...props} className="paper-source">
          {block.tex}
        </pre>
      );
  }
}

/** An SVG is a drawing, which has a dark version (see paper.css). Image names keep their extension. */
export const pictureClass = (file: string) => (file.toLowerCase().endsWith(".svg") ? "paper-drawing" : undefined);

function FigureImage({ file, width, alt, info }: { file: string | null; width: number; alt: string; info: PaperInfo }) {
  const url = file === null ? undefined : info.imageUrl(file);
  if (url === undefined) return <div className="paper-source">{file === null ? "No image chosen" : `Image not found: ${file}`}</div>;
  return <img src={url} alt={alt} className={pictureClass(file!)} style={{ width: `${width}%` }} />;
}

function Caption({ block, info }: { block: Extract<ContentBlock, { type: "figure" | "table" }>; info: PaperInfo }) {
  return (
    <figcaption>
      {info.labels.get(block.id)}
      {block.caption.length > 0 && ": "}
      <Text content={block.caption} info={info} />
    </figcaption>
  );
}

function StatementView({ statement, info }: { statement: Statement; info: PaperInfo }) {
  const { blocks, name } = statement;
  const isProof = statement.type === "proof";
  const Title = isProof ? "em" : "strong";
  const title = (
    <span className="paper-statement-title">
      <Title>{info.labels.get(statement.id) ?? "Proof"}</Title>
      {name.length > 0 && (
        <>
          {" ("}
          <Text content={name} info={info} />)
        </>
      )}
      <Title>.</Title>{" "}
    </span>
  );
  const end = isProof ? (
    <span className="paper-proof-end" role="img" aria-label="End of proof">
      □
    </span>
  ) : null;

  // The title runs into the first paragraph and the end mark sits on the last one's line, when there are such paragraphs
  const titleInText = blocks[0]?.type === "paragraph";
  const endInText = blocks.at(-1)?.type === "paragraph";
  return (
    <div {...nodeProps(statement.id)} className={`paper-statement paper-${statement.type}`}>
      {!titleInText && <p>{title}</p>}
      {blocks.map((block, index) => (
        <ContentBlockView
          key={block.id}
          block={block}
          info={info}
          before={titleInText && index === 0 && title}
          after={endInText && index === blocks.length - 1 && end}
        />
      ))}
      {!endInText && end && <p>{end}</p>}
    </div>
  );
}
