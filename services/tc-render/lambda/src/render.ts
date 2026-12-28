import { dbClient } from './aws.js';
import { unified } from 'unified';
import rehypeStringify from 'rehype-stringify';
import rehypeEasytex from 'rehype-easytex';
import rehypeKatex from 'rehype-katex';
import rehypeParse from 'rehype-parse';

export async function renderArticle(articleId: string, opts: {
    writeOutput: (id: string, html: string) => Promise<string>;
}) {

    const client = new dbClient
    await client.connect();

    try {
        const texSource = await client.getTexSource(articleId);

        const bodyHtml = String(
            await unified()
                .use(rehypeParse, { fragment: true })
                .use(rehypeEasytex)
                .use(rehypeKatex, { output: 'mathml' })
                .use(rehypeStringify)
                .process(texSource)
        );

        const url = await opts.writeOutput(articleId, bodyHtml);
        await client.updateArticleAfterRenderSuccess(articleId, url);

    } catch (err) {
        await client.updateArticleAfterRenderFailure(articleId);
        throw err;
    } finally {
        await client.end();
    }
}
