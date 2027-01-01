// A pretended Claude Code for npm test: it answers the way the real one writes its log. Its last words depend on what it is asked.
const args = process.argv.slice(2); let text = ''; for await (const c of process.stdin) text += c;
const say = o => process.stdout.write(JSON.stringify(o) + '\n'), id = args[args.indexOf('--resume') + 1] ?? null, resumed = args.includes('--resume');
say({ type: 'system', subtype: 'init', session_id: id }); say({ type: 'user', message: { content: 'not shown' } });
say({ type: 'assistant', message: { content: [{ type: 'text', text: 'I begin.' }, { type: 'tool_use', name: 'Skill', input: { skill: resumed ? 'minnu-episode' : 'minnu-story' } }] } });
say({ type: 'assistant', parent_tool_use_id: 'x', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'x', description: 'Counts the pictures' } }] } });
if (text.includes('WAIT FOR EVER')) setInterval(() => {}, 1000);
else if (text.includes('BREAK')) process.exit(1);
else say({ type: 'result', subtype: 'success', is_error: false, result: resumed ? 'FINISHED\n\nThe video is there. ' + (/Their own words:\n\n(.*)/.exec(text)?.[1] ?? '') : '**WAITING FOR THE CREATOR: story**\n\n## മഴ\n\n- **Minnu:** "ഹായ്!"', permission_denials: [] });
