const fs = require('fs');
const vm = require('vm');

function extractConversation(filename) {
    console.log(`📄 Analyzing: ${filename}`);
    
    const content = fs.readFileSync(filename, 'utf8');
    const scriptTag = content
        .match(/<script[^<]+window.__reactRouterContext.streamController.enqueue\([\s\S]+?<\/script>/)?.[0]
        ?.replace(/<script.*?>|<\/script>[\s\S]*/g, '');
    
    if (!scriptTag) {
        console.log('❌ No React Router script found');
        return;
    }
    
    let pathMappings = [];
    
    const sandbox = {
        window: {
            __reactRouterContext: {
                streamController: {
                    enqueue: (data) => {
                        // Parse the JSON payload
                        let parsedData;
                        try {
                            parsedData = typeof data === 'string' ? JSON.parse(data) : data;
                        } catch (e) {
                            console.log('Failed to parse data as JSON:', e.message);
                            return;
                        }

                        // Build reference table
                        let referenceTable = new Map();
                        if (Array.isArray(parsedData)) {
                            parsedData.forEach((item, index) => {
                                referenceTable.set(index, item);
                            });
                        }

                        const traverse = (obj, path = '$', depth = 0) => {
                            if (depth > 15) return;
                            
                            if (typeof obj === 'string' && obj.length > 0 && obj !== 'undefined') {
                                pathMappings.push({ path, value: obj });
                            } else if (Array.isArray(obj)) {
                                obj.forEach((item, index) => {
                                    if (typeof item === 'number') {
                                        const resolved = referenceTable.get(item);
                                        if (resolved && typeof resolved === 'string') {
                                            pathMappings.push({
                                                path: `${path}[${index}] -> $[${item}]`,
                                                value: resolved
                                            });
                                        } else if (resolved) {
                                            traverse(resolved, `${path}[${index}] -> $[${item}]`, depth + 1);
                                        }
                                    } else {
                                        traverse(item, `${path}[${index}]`, depth + 1);
                                    }
                                });
                            } else if (typeof obj === 'object' && obj !== null) {
                                Object.keys(obj).forEach(key => {
                                    if (key.startsWith('_') && typeof obj[key] === 'number') {
                                        const resolved = referenceTable.get(obj[key]);
                                        if (resolved && typeof resolved === 'string') {
                                            pathMappings.push({
                                                path: `${path}.${key} -> $[${obj[key]}]`,
                                                value: resolved
                                            });
                                        } else if (resolved) {
                                            traverse(resolved, `${path}.${key} -> $[${obj[key]}]`, depth + 1);
                                        }
                                    } else {
                                        traverse(obj[key], `${path}.${key}`, depth + 1);
                                    }
                                });
                            }
                        };
                        
                        traverse(parsedData);
                    }
                }
            }
        }
    };
    
    vm.createContext(sandbox);
    vm.runInContext(scriptTag, sandbox);
    
    console.log(`📊 Found ${pathMappings.length} total path mappings`);
    
    // Use the exact same path pattern as the working extractor
    const conversationTurns = pathMappings.filter(({ path, value }) => {
        const isConversationPath = path.match(/\[0\]\s*->\s*\$\[\d+\]$/);
        const isConversationalLength = value.length >= 5 && value.length <= 5000;
        const notNoise = !(
            value.match(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/) || // UUIDs
            value.includes('http') || value.includes('www.') || // URLs
            value.includes('Information about the original user was redacted') || // System messages
            value.includes('The output of this plugin was redacted') || // System messages
            value.match(/^turn\d+image\d+/) || // Image references
            value.includes('openai.com') || value.includes('mail.') || // Email domains
            value.split(' ').length <= 1 // Single word strings (often system config)
        );
        return isConversationPath && isConversationalLength && notNoise;
    });
    
    console.log(`🎯 Clean conversation turns: ${conversationTurns.length}`);
    
    // Deduplicate by content (same text may appear multiple times)
    const uniqueTurns = [];
    const seenValues = new Set();
    
    conversationTurns.forEach(turn => {
        if (!seenValues.has(turn.value)) {
            seenValues.add(turn.value);
            uniqueTurns.push(turn);
        }
    });
    
    // Sort by the reference number in the path to maintain conversation order
    const sortedTurns = uniqueTurns.sort((a, b) => {
        const extractNumber = (path) => {
            const match = path.match(/\$\[(\d+)\]$/);
            return match ? parseInt(match[1]) : 0;
        };
        return extractNumber(a.path) - extractNumber(b.path);
    });
    
    console.log(`🧹 Unique conversation turns: ${sortedTurns.length}`);
    
    console.log('\n💬 CLEAN CONVERSATION:');
    console.log('--');
    
    sortedTurns.forEach((item, index) => {
        const speaker = index % 2 === 0 ? 'User' : 'AI';
        const truncated = item.value.length > 200 ? item.value.substring(0, 200) + ' [...]' : item.value;
        console.log(`${speaker}: ${truncated}`);
    });
    
    console.log('--');
    console.log(`\n📈 CLEAN SUMMARY:`);
    console.log(`   Total path mappings: ${pathMappings.length}`);
    console.log(`   Conversation turns found: ${conversationTurns.length}`);
    console.log(`   Unique turns: ${sortedTurns.length}`);
    console.log(`   Extraction rate: ${(sortedTurns.length / pathMappings.length * 100).toFixed(3)}%`);
    
    return sortedTurns;
}

// Run the extractor
const filename = process.argv[2] || '__debug_out.html';
extractConversation(filename);
