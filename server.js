const express = require('express');
const cors = require('cors');
const cheerio = require('cheerio');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors()); // Allow frontend to communicate with this API

app.get('/api/audit', async (req, res) => {
  const targetUrl = req.query.url;

  if (!targetUrl) {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    // 1. Fetch the HTML from the target website
    const response = await fetch(targetUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SEO-Auditor-Bot/1.0)' }
    });
    
    if (!response.ok) throw new Error('Could not fetch the website');
    
    const html = await response.text();
    const $ = cheerio.load(html); // Load HTML into Cheerio

    // 2. Perform the Audits!
    
    // -- SEO Audits --
    const title = $('title').text();
    const metaDesc = $('meta[name="description"]').attr('content');
    const h1Count = $('h1').length;
    
    // -- Performance Audits --
    const totalImages = $('img').length;
    const lazyImages = $('img[loading="lazy"]').length;
    
    // -- Essential Audits --
    const isHttps = targetUrl.startsWith('https://');
    const viewport = $('meta[name="viewport"]').attr('content');

    // 3. Format the data perfectly for our React Frontend
    const result = {
      url: targetUrl,
      timestamp: new Date().toLocaleTimeString(),
      stats: { pass: 0, warning: 0, fail: 0 },
      categories: [
        {
          id: 'seo',
          title: 'Technical SEO',
          items: [
            {
              id: 'title',
              name: 'Page Title',
              status: title ? (title.length > 60 ? 'warning' : 'pass') : 'fail',
              suggestion: title ? `Title found (${title.length} chars). Keep it under 60 chars.` : 'Missing <title> tag.',
              snippet: title || '<!-- Missing Title -->'
            },
            {
              id: 'meta-desc',
              name: 'Meta Description',
              status: metaDesc ? 'pass' : 'fail',
              suggestion: metaDesc ? 'Meta description is present.' : 'Add a <meta name="description"> to improve click-through rates on Google.',
              snippet: metaDesc || '<!-- Missing Meta Description -->'
            },
            {
              id: 'h1',
              name: 'H1 Tag Presence',
              status: h1Count === 1 ? 'pass' : (h1Count === 0 ? 'fail' : 'warning'),
              suggestion: `Found ${h1Count} H1 tags. You should have exactly one H1 per page.`,
              snippet: `<h1>...</h1> Count: ${h1Count}`
            }
          ]
        },
        {
          id: 'performance',
          title: 'Performance & Content',
          items: [
            {
              id: 'lazy-loading',
              name: 'Image Lazy Loading',
              status: totalImages === 0 ? 'pass' : (lazyImages / totalImages > 0.5 ? 'pass' : 'warning'),
              suggestion: `Found ${totalImages} images. ${lazyImages} are lazy-loaded. Add loading="lazy" to images below the fold.`,
              snippet: `<img loading="lazy" src="..." />`
            }
          ]
        },
        {
          id: 'essentials',
          title: 'Audit Essentials',
          items: [
            {
              id: 'https',
              name: 'HTTPS Security',
              status: isHttps ? 'pass' : 'fail',
              suggestion: isHttps ? 'Site is secure.' : 'Site is not using HTTPS. Update to secure connections.',
              snippet: targetUrl
            },
            {
              id: 'viewport',
              name: 'Mobile Viewport',
              status: viewport ? 'pass' : 'fail',
              suggestion: viewport ? 'Viewport configured correctly for mobile.' : 'Missing viewport tag. Site will not be mobile-responsive.',
              snippet: viewport ? `<meta name="viewport" content="${viewport}">` : '<!-- Missing Viewport -->'
            }
          ]
        }
      ]
    };

    // Calculate overall stats dynamically
    const allItems = result.categories.flatMap(c => c.items);
    result.stats.pass = allItems.filter(i => i.status === 'pass').length;
    result.stats.warning = allItems.filter(i => i.status === 'warning').length;
    result.stats.fail = allItems.filter(i => i.status === 'fail').length;

    // Send the data back to the frontend
    res.json(result);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ SEO Auditor Backend is running on http://localhost:${PORT}`);
});
