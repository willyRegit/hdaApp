<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

function body_json() { $raw=file_get_contents('php://input'); return $raw?json_decode($raw,true):[]; }

switch (true) {
  // AUTH
  case $uri==='/api/auth/register' && $method==='POST':
    $d = body_json();
    $email = trim($d['email'] ?? ''); $name = trim($d['name'] ?? ''); $password = $d['password'] ?? '';
    if (!$email || !$password) json(['error'=>'missing email/password'], 400);
    $stmt = pdo()->prepare('SELECT id FROM users WHERE email=?'); $stmt->execute([$email]); if ($stmt->fetch()) json(['error'=>'exists'], 409);
    $hash = password_hash($password, PASSWORD_DEFAULT);
    pdo()->prepare('INSERT INTO users(email,name,password_hash,provider,role) VALUES(?,?,?,?,?)')->execute([$email,$name,'email'===''?$hash:$hash,'email','admin']);
    $uid = (int) pdo()->lastInsertId();
    $token = random_token(16); $ttl=TOKEN_TTL_MINUTES; pdo()->prepare('INSERT INTO sessions(user_id,token,expires_at) VALUES(?,?,DATE_ADD(NOW(), INTERVAL ? MINUTE))')->execute([$uid,$token,$ttl]);
    json(['token'=>$token,'user'=>['id'=>$uid,'email'=>$email,'name'=>$name,'role'=>'admin']]);
  case $uri==='/api/auth/login' && $method==='POST':
    $d = body_json(); $email=trim($d['email']??''); $password=$d['password']??'';
    $stmt = pdo()->prepare('SELECT * FROM users WHERE email=?'); $stmt->execute([$email]); $u=$stmt->fetch();
    if (!$u || !password_verify($password, $u['password_hash']??'')) json(['error'=>'invalid'], 401);
    $token = random_token(16); $ttl=TOKEN_TTL_MINUTES; pdo()->prepare('INSERT INTO sessions(user_id,token,expires_at) VALUES(?,?,DATE_ADD(NOW(), INTERVAL ? MINUTE))')->execute([$u['id'],$token,$ttl]);
    json(['token'=>$token,'user'=>['id'=>$u['id'],'email'=>$u['email'],'name'=>$u['name'],'role'=>$u['role']]]);
  case $uri==='/api/auth/me' && $method==='GET':
    $u = auth_user(); if (!$u) json(['user'=>null]); json(['user'=>['id'=>$u['user_id'],'email'=>$u['email'],'name'=>$u['name'],'role'=>$u['role']]]);

  // BOOKS
  case $uri==='/api/books' && $method==='GET':
    $rs = pdo()->query('SELECT * FROM books ORDER BY id DESC')->fetchAll(); json(['items'=>$rs]);
  case $uri==='/api/books' && $method==='POST':
    require_admin();
    $d = body_json();
    $langs = isset($d['languages']) ? json_encode($d['languages']) : json_encode(['fr']);
    pdo()->prepare('INSERT INTO books(slug,title,subtitle,series,languages,description,rating,cover_url,availability_ebook,availability_audiobook,availability_music,physical_link) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([
        $d['slug']??null,$d['title']??'', $d['subtitle']??null, $d['series']??null, $langs, $d['description']??null, $d['rating']??null, $d['cover_url']??null,
        !empty($d['availability_ebook'])?1:0, !empty($d['availability_audiobook'])?1:0, !empty($d['availability_music'])?1:0, $d['physical_link']??null
      ]);
    json(['id'=>(int)pdo()->lastInsertId()]);
  case preg_match('#^/api/books/(\d+)$#',$uri,$m) && $method==='GET':
    $stmt = pdo()->prepare('SELECT * FROM books WHERE id=?'); $stmt->execute([$m[1]]); $b=$stmt->fetch(); json($b?:[], $b?200:404);
  case preg_match('#^/api/books/(\d+)$#',$uri,$m) && $method==='PUT':
    require_admin(); $d=body_json(); $langs=isset($d['languages'])?json_encode($d['languages']):null; $sql='UPDATE books SET title=?,subtitle=?,series=?,languages=?,description=?,rating=?,cover_url=?,availability_ebook=?,availability_audiobook=?,availability_music=?,physical_link=? WHERE id=?';
    pdo()->prepare($sql)->execute([$d['title']??'', $d['subtitle']??null, $d['series']??null, $langs, $d['description']??null, $d['rating']??null, $d['cover_url']??null, !empty($d['availability_ebook'])?1:0, !empty($d['availability_audiobook'])?1:0, !empty($d['availability_music'])?1:0, $d['physical_link']??null, $m[1]]);
    json(['ok'=>true]);
  case preg_match('#^/api/books/(\d+)$#',$uri,$m) && $method==='DELETE':
    require_admin(); pdo()->prepare('DELETE FROM books WHERE id=?')->execute([$m[1]]); json(['ok'=>true]);

  // CHAPTERS minimal
  case preg_match('#^/api/books/(\d+)/chapters$#',$uri,$m) && $method==='GET':
    $stmt=pdo()->prepare('SELECT * FROM chapters WHERE book_id=? ORDER BY order_no'); $stmt->execute([$m[1]]); json(['items'=>$stmt->fetchAll()]);
  case preg_match('#^/api/books/(\d+)/chapters$#',$uri,$m) && $method==='POST':
    require_admin(); $d=body_json(); pdo()->prepare('INSERT INTO chapters(book_id,title,order_no,audio_url) VALUES(?,?,?,?)')->execute([$m[1], $d['title']??'', $d['order_no']??0, $d['audio_url']??null]); json(['id'=>(int)pdo()->lastInsertId()]);

  // ATTACHMENTS
  case $uri==='/api/attachments' && $method==='GET':
    $bookId = $_GET['bookId'] ?? null; $stmt = $bookId ? pdo()->prepare('SELECT * FROM attachments WHERE book_id=? ORDER BY id DESC') : pdo()->prepare('SELECT * FROM attachments ORDER BY id DESC');
    $stmt->execute($bookId?[$bookId]:[]); json(['items'=>$stmt->fetchAll()]);
  case $uri==='/api/attachments' && $method==='POST':
    require_admin(); $d=body_json(); pdo()->prepare('INSERT INTO attachments(book_id,chapter_id,type,title,url,lang) VALUES(?,?,?,?,?,?)')->execute([$d['book_id'],$d['chapter_id']??null,$d['type'],$d['title']??null,$d['url'],$d['lang']??'any']); json(['id'=>(int)pdo()->lastInsertId()]);

  // UPLOAD
  case $uri==='/api/upload' && $method==='POST':
    require_admin(); if (!isset($_FILES['file'])) json(['error'=>'no file'],400); $f=$_FILES['file']; if ($f['error']!==UPLOAD_ERR_OK) json(['error'=>'upload error'],400);
    $ext=pathinfo($f['name'], PATHINFO_EXTENSION); $name=uniqid('wr_').'.'.$ext; $dest=UPLOAD_DIR.'/'.$name; move_uploaded_file($f['tmp_name'],$dest); json(['url'=>UPLOAD_URL.'/'.$name]);

  // ANALYTICS: track pageview
  case $uri==='/api/analytics/track' && $method==='POST':
    $d=body_json();
    $sid=$d['sid']??null; if(!$sid) $sid = bin2hex(random_bytes(8));
    $user = auth_user();
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? null;
    // upsert session
    $stmt = pdo()->prepare('SELECT id FROM analytics_sessions WHERE sid=?'); $stmt->execute([$sid]);
    if ($stmt->fetch()) {
      pdo()->prepare('UPDATE analytics_sessions SET last_seen=NOW(), ua=? WHERE sid=?')->execute([$ua, $sid]);
    } else {
      pdo()->prepare('INSERT INTO analytics_sessions(sid,user_id,user_email,ua) VALUES(?,?,?,?)')
        ->execute([$sid, $user['user_id']??null, $user['email']??null, $ua]);
    }
    // insert pageview
    pdo()->prepare('INSERT INTO analytics_pageviews(sid,path,referrer,lang,screen_w,screen_h,tz) VALUES(?,?,?,?,?,?,?)')
      ->execute([$sid, $d['path']??'/', $d['referrer']??null, $d['lang']??null, $d['screen_w']??null, $d['screen_h']??null, $d['tz']??null]);
    json(['ok'=>true,'sid'=>$sid]);

  // ANALYTICS: summary
  case $uri==='/api/analytics/summary' && $method==='GET':
    $from = $_GET['from'] ?? date('Y-m-d', strtotime('-7 days'));
    $to = $_GET['to'] ?? date('Y-m-d');
    $sum = [];
    $stmt = pdo()->prepare("SELECT DATE(created_at) d, COUNT(*) c FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY d ORDER BY d");
    $stmt->execute([$from,$to]); $sum['daily']=$stmt->fetchAll();
    $stmt = pdo()->prepare("SELECT path, COUNT(*) c FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY path ORDER BY c DESC LIMIT 20");
    $stmt->execute([$from,$to]); $sum['top_pages']=$stmt->fetchAll();
    $stmt = pdo()->prepare("SELECT COUNT(DISTINCT sid) as sessions FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ?");
    $stmt->execute([$from,$to]); $sum['sessions']=$stmt->fetch()['sessions']??0;
    $stmt = pdo()->prepare("SELECT COUNT(*) as pageviews FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ?");
    $stmt->execute([$from,$to]); $sum['pageviews']=$stmt->fetch()['pageviews']??0;
    json($sum);

  default:
    json(['error'=>'not found','path'=>$uri],404);
}
