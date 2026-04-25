import os
import re

directories = ['app', 'components']
icon_map = {
    'person': 'User',
    'dashboard': 'LayoutDashboard',
    'public': 'Globe',
    'map': 'Map',
    'bar_chart': 'BarChart3',
    'settings': 'Settings',
    'help': 'HelpCircle',
    'logout': 'LogOut',
    'trending_up': 'TrendingUp',
    'co2': 'Cloud',
    'groups': 'Users',
    'forest': 'TreePine',
    'add': 'Plus',
    'error': 'AlertCircle',
    'progress_activity': 'Loader2',
    'eco': 'Leaf',
    'arrow_forward': 'ArrowRight',
    'analytics': 'LineChart',
    'share': 'Share2',
    'mail': 'Mail',
    'close': 'X',
    'check_circle': 'CheckCircle2',
    'my_location': 'MapPin',
    'upload_file': 'Upload',
    'location_on': 'MapPin',
    'check': 'Check',
}

# The regex uses style=\{\{.*?\}\} to handle React style objects safely
pattern = re.compile(r'<span\s+className="([^"]*material-symbols-outlined[^"]*)"\s*(?:style=\{\{.*?\}\})?>\s*([^<]*)\s*</span>')

for root_dir in directories:
    for dirpath, _, filenames in os.walk(root_dir):
        for filename in filenames:
            if filename.endswith('.tsx'):
                filepath = os.path.join(dirpath, filename)
                with open(filepath, 'r') as f:
                    content = f.read()
                
                if 'material-symbols-outlined' not in content:
                    continue
                
                print(f"Processing {filepath}")
                used_icons = set()
                
                def replacer(match):
                    classes = match.group(1)
                    icon_text = match.group(2).strip()
                    new_classes = classes.replace('material-symbols-outlined', '').replace('  ', ' ').strip()
                    
                    if not icon_text:
                        return r''
                    
                    lucide_icon = icon_map.get(icon_text, 'Box')
                    used_icons.add(lucide_icon)
                    
                    if new_classes:
                        return f'<{lucide_icon} className="{new_classes}" />'
                    else:
                        return f'<{lucide_icon} />'
                
                new_content = pattern.sub(replacer, content)
                
                if used_icons:
                    # check if already imported
                    import_match = re.search(r"import\s+\{([^}]+)\}\s+from\s+'lucide-react'", new_content)
                    if import_match:
                        existing = [x.strip() for x in import_match.group(1).split(',')]
                        all_icons = set(existing).union(used_icons)
                        new_import = f"import {{ {', '.join(sorted(list(all_icons)))} }} from 'lucide-react'"
                        new_content = new_content[:import_match.start()] + new_import + new_content[import_match.end():]
                    else:
                        import_statement = f"import {{ {', '.join(sorted(list(used_icons)))} }} from 'lucide-react'\n"
                        lines = new_content.split('\n')
                        last_import_index = -1
                        for i, line in enumerate(lines):
                            if line.startswith('import '):
                                last_import_index = i
                        if last_import_index != -1:
                            lines.insert(last_import_index + 1, import_statement.strip())
                        else:
                            lines.insert(0, import_statement.strip())
                        new_content = '\n'.join(lines)
                
                with open(filepath, 'w') as f:
                    f.write(new_content)
                print(f"Updated {filepath}")
