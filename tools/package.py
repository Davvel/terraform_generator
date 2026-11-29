from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
out=root.parent/'terraform_generator_v0.14.1_Update.zip'
exclude={'.qa','.git','.openai','node_modules','__pycache__'}
with ZipFile(out,'w',ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(root.rglob('*')):
        if p.is_file() and not any(s in exclude for s in p.relative_to(root).parts) and p.suffix!='.zip' and p.name!='config.js':
            z.write(p,Path('terraform_generator')/p.relative_to(root))
print(out)
