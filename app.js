const Blog = (() => {
  const KEY = 'blog_posts_v1';

  function load(){
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
    catch { return []; }
  }
  function save(posts){ localStorage.setItem(KEY, JSON.stringify(posts)); }

  function ensureSeed(){
    const posts = load();
    if (posts.length) return;
    const now = Date.now();
    const seed = [
      {
        id: uuid(),
        title: "Welcome to your blog",
        slug: "welcome",
        content: "# Hello!\nThis is a starter post. Edit or delete it.\n\n- Supports **Markdown**\n- Stores posts in localStorage\n- Toggle *Publish* to show as public",
        tags: ["intro","guide"],
        published: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: uuid(),
        title: "Draft example",
        slug: "draft-example",
        content: "This is a draft. It won’t appear as *published*.",
        tags: ["draft"],
        published: false,
        createdAt: now,
        updatedAt: now
      }
    ];
    save(seed);
  }

  function listPosts(){
    return load().sort((a,b)=> b.updatedAt - a.updatedAt);
  }

  function getPost(id){
    return load().find(p => p.id === id) || null;
  }

  function deletePost(id){
    const posts = load().filter(p => p.id !== id);
    save(posts);
  }

  function upsertPost(data){
    const posts = load();
    const idx = posts.findIndex(p => p.id === data.id);
    const now = Date.now();
    const doc = {
      id: data.id,
      title: (data.title || '').slice(0,140),
      slug: slugify(data.title || ''),
      content: data.content || '',
      tags: Array.isArray(data.tags) ? Array.from(new Set(data.tags.map(t=>t.trim()).filter(Boolean))) : [],
      published: !!data.published,
      createdAt: idx >= 0 ? posts[idx].createdAt : now,
      updatedAt: now
    };
    if (idx >= 0) posts[idx] = doc; else posts.push(doc);
    save(posts);
    return doc;
  }

  function uuid(){

    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c=>{
      const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function slugify(s){
    return (s || '')
      .toLowerCase()
      .normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,'-')
      .replace(/(^-|-$)/g,'')
      .slice(0,80) || 'untitled';
  }

  function parseTags(s){
    if (!s) return [];
    return s.split(',').map(t => t.trim()).filter(Boolean);
  }

  function escape(html){
    const map = { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' };
    return String(html).replace(/[&<>"']/g, m => map[m]);
  }

  function renderMarkdown(md){
    if (!md) return '';
    let out = escape(md);

    out = out.replace(/```([\s\S]*?)```/g, (_m, code) => `<pre><code>${escape(code)}</code></pre>`);
    out = out.replace(/`([^`]+)`/g, (_m, code)=> `<code>${escape(code)}</code>`);
    out = out.replace(/^###### (.*)$/gm, '<h6>$1</h6>')
             .replace(/^##### (.*)$/gm, '<h5>$1</h5>')
             .replace(/^#### (.*)$/gm, '<h4>$1</h4>')
             .replace(/^### (.*)$/gm, '<h3>$1</h3>')
             .replace(/^## (.*)$/gm, '<h2>$1</h2>')
             .replace(/^# (.*)$/gm, '<h1>$1</h1>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    out = out.replace(/(^|\n)[ \t]*- (.*)(?=(\n[ \t]*- )|\n*$)/gs, block=>{
      const items = block.trim().split(/\n[ \t]*- /).map(s=>s.replace(/^[\n\s-]+/,'')).filter(Boolean);
      if (items.length < 2) return block;
      return '\n<ul>\n' + items.map(i=>`  <li>${i}</li>`).join('\n') + '\n</ul>';
    });
    out = out.split(/\n{2,}/).map(p=>{
      if (/^<h\d|^<ul>|^<pre>|^<blockquote>|^<p>|^<code>/.test(p.trim())) return p;
      return `<p>${p.replace(/\n/g,'<br>')}</p>`;
    }).join('\n');

    return out;
  }

  return {
    store: { ensureSeed, listPosts, getPost, deletePost, upsertPost },
    renderMarkdown, uuid, parseTags, slugify, escape
  };
})();
