@js:
(function() {
    // sjshb57 | https://github.com/sjshb57/legado-57 | v3.1.0
    var Config = {
        punctuationsToRemove: '.。,，、',
        convertZeroToPreface: false,
        defaultSuffix: '章',
        preserveSuffixes: '卷次'
    };

    var digits = {};
    ['零〇', '一壹', '二两兩贰貳', '三叁參', '四肆', '五伍', '六陆陸', '七柒', '八捌', '九玖'].forEach(function(group, n) {
        for (var i = 0; i < group.length; i++) digits[group.charAt(i)] = n;
    });
    var units = {
        '十': 10,
        '拾': 10,
        '百': 100,
        '佰': 100,
        '千': 1000,
        '仟': 1000,
        '万': 10000,
        '萬': 10000
    };

    var chars = Object.keys(digits).concat(Object.keys(units)).join('');

    function escapeClass(s) {
        return s.replace(/[\\\]\[\-\^]/g, '\\$&');
    }

    var suffixes = '章节回集卷部篇话讲段' + Config.preserveSuffixes;
    var timeUnits = '季年月日周天期次'.split('').filter(function(c) {
        return suffixes.indexOf(c) < 0;
    }).join('');
    var timeGuard = timeUnits ? new RegExp('^[' + escapeClass(timeUnits) + ']') : null;
    var chapter = new RegExp('^(第)?(\\d+|[' + chars + ']+)([' + escapeClass(suffixes) + ']?)([\\s\\S]*)$');

    var escaped = escapeClass(Config.punctuationsToRemove);
    var leading = new RegExp('^[\\s' + escaped + ']+');
    var trailing = new RegExp('[\\s' + escaped + ']+$');
    var all = escaped ? new RegExp('[' + escaped + ']', 'g') : null;

    var halfToFull = {
        ':': '：',
        '!': '！',
        '?': '？',
        ',': '，',
        ';': '；'
    };

    var blacklist = /求(?:月票|推荐票|订阅|收藏|打赏)|(?:已|待|补|加)更新|已更|加更|补更|上架(?:感言|通知)?|新书(?:发布|推荐)|章节(?:说明|通知)|免费领取|节日快乐/;

    function convert(s) {
        if (/^\d+$/.test(s)) return s;
        var total = 0,
            section = 0,
            pending = '',
            hasUnit = false;
        for (var i = 0; i < s.length; i++) {
            var c = s.charAt(i),
                u = units[c];
            if (!u) {
                pending += digits[c];
                continue;
            }
            hasUnit = true;
            var n = pending === '' ? null : Number(pending);
            pending = '';
            if (u < 10000) section += (n === null ? 1 : n) * u;
            else {
                section += n === null ? 0 : n;
                total += (section || 1) * u;
                section = 0;
            }
        }
        return hasUnit ? String(total + section + Number(pending || 0)) : pending;
    }

    function brackets(s) {
        var stack = [''];
        for (var i = 0; i < s.length; i++) {
            var c = s.charAt(i);
            if (c === '(' || c === '（') stack.push('');
            else if ((c === ')' || c === '）') && stack.length > 1) close();
            else stack[stack.length - 1] += c;
        }
        while (stack.length > 1) close();
        return stack[0].replace(/　/g, ' ').replace(/ {2,}/g, ' ').trim();

        function close() {
            var inner = stack.pop().trim();
            if (!blacklist.test(inner)) stack[stack.length - 1] += ' (' + inner + ') ';
        }
    }

    function clean(s) {
        return all ? s.replace(all, '') : s;
    }

    function assemble(prefix, part) {
        part = part.replace(leading, '').replace(trailing, '');
        if (!part) return prefix;
        var c = part.charAt(0);
        if (halfToFull[c]) return prefix + halfToFull[c] + part.slice(1).replace(/^\s+/, '');
        if (/^[：、；？！。，…]/.test(c)) return prefix + part;
        return prefix + ' ' + part;
    }

    var title = brackets(String(result).trim().replace(/[０-９]/g, function(c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
    }));

    if (/^\d+\./.test(title)) {
        var stripped = title.replace(/^[\d.]+/, '').trim();
        if (!stripped) return title;
        title = stripped;
    }

    var m = chapter.exec(title);
    if (!m) return clean(title);
    var number = m[2],
        suffix = m[3],
        part = m[4];
    if (!m[1] && !/^\d+$/.test(number) && !suffix) return clean(title);
    if (!suffix && timeGuard && timeGuard.test(part)) return clean(title);

    suffix = suffix && Config.preserveSuffixes.indexOf(suffix) >= 0 ? suffix : Config.defaultSuffix;
    number = convert(number);

    return assemble(Number(number) === 0 && Config.convertZeroToPreface ? '序' + suffix : '第' + number + suffix, part);
})();
