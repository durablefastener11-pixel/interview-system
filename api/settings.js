const { route } = require('../lib/sheets');
const { getSettings, saveSettings } = require('../lib/settings');

// GET: any signed-in user (theme, lists, scoring). POST: admin only (saved to the "Portal Settings" tab).
const read = route(async (req, res, s) => res.json({ settings: await getSettings(s) }));
const write = route(async (req, res, s) => res.json({ settings: await saveSettings(s, (req.body || {}).settings) }), { admin: true });

module.exports = (req, res) => (req.method === 'POST' ? write(req, res) : read(req, res));
