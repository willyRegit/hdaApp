<?php session_start(); require_once __DIR__.'/../config.php'; if(($_SESSION['uid']??0)<=0) { header('Location: login.php'); exit; }
$pdo=pdo();
if($_SERVER['REQUEST_METHOD']==='POST'){
  if(isset($_POST['upload']) && isset($_FILES['file'])){
    $f=$_FILES['file']; if($f['error']===UPLOAD_ERR_OK){ $ext=pathinfo($f['name'],PATHINFO_EXTENSION); $name=uniqid('wr_').'.'.$ext; move_uploaded_file($f['tmp_name'], UPLOAD_DIR.'/'.$name); $_POST['url']=UPLOAD_URL.'/'.$name; }
  }
  if(isset($_POST['delete'])){ $pdo->prepare('DELETE FROM attachments WHERE id=?')->execute([$_POST['id']]); }
  else {
    $pdo->prepare('INSERT INTO attachments(book_id,chapter_id,type,title,url,lang) VALUES(?,?,?,?,?,?)')
      ->execute([$_POST['book_id'], $_POST['chapter_id']?:null, $_POST['type'], $_POST['title']??null, $_POST['url'], $_POST['lang']??'any']);
  }
}
$books=$pdo->query('SELECT id,title FROM books ORDER BY title')->fetchAll();
$items=$pdo->query('SELECT a.*, b.title as book_title FROM attachments a JOIN books b ON b.id=a.book_id ORDER BY a.id DESC LIMIT 200')->fetchAll();
?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Médias – Admin Willyread</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head><body class="bg-dark text-light">
<div class="container py-4">
  <div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h4 m-0">Médias</h1>
    <div><a class="btn btn-secondary" href="index.php">Retour</a></div>
  </div>
  <div class="row g-3">
    <div class="col-md-5">
      <form method="post" enctype="multipart/form-data" class="card card-body bg-secondary">
        <div class="mb-2"><label class="form-label">Livre</label>
          <select name="book_id" class="form-select" required>
            <?php foreach($books as $b){ echo '<option value="'.$b['id'].'">'.htmlspecialchars($b['title']).'</option>'; } ?>
          </select>
        </div>
        <div class="mb-2"><label class="form-label">Type</label>
          <select name="type" class="form-select"><option>image</option><option>video</option><option>audio</option><option>illustration</option></select>
        </div>
        <div class="mb-2"><label class="form-label">Titre</label><input class="form-control" name="title"></div>
        <div class="mb-2"><label class="form-label">Langue</label><input class="form-control" name="lang" placeholder="fr|en|any" value="any"></div>
        <div class="mb-2"><label class="form-label">Fichier (ou URL)</label><input class="form-control" type="file" name="file"></div>
        <div class="mb-2"><label class="form-label">URL (si pas d’upload)</label><input class="form-control" name="url"></div>
        <div class="d-flex gap-2"><button name="upload" value="1" class="btn btn-warning">Enregistrer</button></div>
      </form>
    </div>
    <div class="col-md-7">
      <div class="list-group">
        <?php foreach($items as $a): ?>
          <div class="list-group-item bg-secondary text-light mb-2">
            <div class="d-flex justify-content-between"><div><strong><?=htmlspecialchars($a['book_title'])?></strong> — <?=htmlspecialchars($a['type'])?> — <span class="small"><?=htmlspecialchars($a['lang'])?></span></div>
              <form method="post" onsubmit="return confirm('Supprimer ?')">
                <input type="hidden" name="id" value="<?=$a['id']?>"><button name="delete" value="1" class="btn btn-sm btn-danger">Supprimer</button>
              </form>
            </div>
            <div class="small opacity-75 text-truncate">URL: <?=htmlspecialchars($a['url'])?></div>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </div>
</div>
</body></html>