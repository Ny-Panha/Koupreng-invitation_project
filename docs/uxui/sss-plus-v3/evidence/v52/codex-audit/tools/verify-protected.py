import hashlib, json, pathlib, subprocess, sys
root=pathlib.Path.cwd()
base=sys.argv[1] if len(sys.argv)>1 else 'b7ed7166a6dace99228a2d291a45aba8f6e51a90'
manifest=subprocess.check_output(['git','show',f'{base}:docs/uxui/sss-plus-v3/evidence/v50/protected-files.sha256']).decode()
paths=[line.split('  ',1)[1] for line in manifest.splitlines() if line.strip()]
tree=subprocess.check_output(['git','ls-tree','-r',base]).decode().splitlines()
blobs={line.split('\t',1)[1]:line.split()[2] for line in tree}
proc=subprocess.Popen(['git','cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def normalize(data): return data if b'\0' in data else data.replace(b'\r\n',b'\n')
rows=[]
for name in paths:
    proc.stdin.write((blobs[name]+'\n').encode()); proc.stdin.flush()
    header=proc.stdout.readline().split(); data=proc.stdout.read(int(header[2])); proc.stdout.read(1)
    expected=hashlib.sha256(normalize(data)).hexdigest()
    file=root/name
    actual=hashlib.sha256(normalize(file.read_bytes())).hexdigest() if file.exists() else None
    rows.append({'path':name,'baselineSha256':expected,'currentSha256':actual,'match':expected==actual})
proc.stdin.close(); proc.wait()
result={'baseline':base,'protectedPaths':len(rows),'normalization':'CRLF to LF for nonbinary files; binary exact','mismatches':[row for row in rows if not row['match']],'files':rows}
name='protected-v51.json' if base.startswith('b7ed') else 'protected-release.json'
path=root/'output/v52-audit'/name
path.parent.mkdir(parents=True,exist_ok=True)
path.write_text(json.dumps(result,indent=2))
print(json.dumps({k:v for k,v in result.items() if k!='files'}))
raise SystemExit(bool(result['mismatches']))
