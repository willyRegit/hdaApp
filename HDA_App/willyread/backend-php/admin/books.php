<?php session_start(); require_once __DIR__.'/../config.php'; if(($_SESSION['uid']??0)<=0) { header('Location: login.php'); exit; }
$pdo=pdo();
if($_SERVER['REQUEST_METHOD']==='POST'){
  if(isset($_POST['delete'])){ $pdo->prepare('DELETE FROM books WHERE id=?')->execute([$_POST['id']]); }
  else {
    $langs=json_encode(array_map('trim', explode(',', $_POST['languages'] ?? 'fr')));
    if(empty($_POST['id'])){
      $pdo->prepare('INSERT INTO books(title,subtitle,series,languages,description,rating,cover_url,availability_ebook,availability_audiobook,availability_music,physical_link) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$_POST['title'],$_POST['subtitle']??null,$_POST['series']??null,$langs,$_POST['description']??null,$_POST['rating']??null,$_POST['cover_url']??null, isset($_POST['availability_ebook'])?1:0, isset($_POST['availability_audiobook'])?1:0, isset($_POST['availability_music'])?1:0, $_POST['physical_link']??null]);
    } else {
      $pdo->prepare('UPDATE books SET title=?,subtitle=?,series=?,languages=?,description=?,rating=?,cover_url=?,availability_ebook=?,availability_audiobook=?,availability_music=?,physical_link=? WHERE id=?')
      ->execute([$_POST['title'],$_POST['subtitle']??null,$_POST['series']??null,$langs,$_POST['description']??null,$_POST['rating']??null,$_POST['cover_url']??null, isset($_POST['availability_ebook'])?1:0, isset($_POST['availability_audiobook'])?1:0, isset($_POST['availability_music'])?1:0, $_POST['physical_link']??null, $_POST['id']]);
    }
  }
}
$items=$pdo->query('SELECT * FROM books ORDER BY id DESC')->fetchAll();
$edit=null; if(isset($_GET['id'])){ $st=$pdo->prepare('SELECT * FROM books WHERE id=?'); $st->execute([$_GET['id']]); $edit=$st->fetch(); }
?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Livres – Admin Willyread</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head><body class="bg-dark text-light">
<div class="container py-4">
  <div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h4 m-0">Livres</h1>
    <div><a class="btn btn-secondary" href="index.php">Retour</a></div>
  </div>

  <div class="row g-3">
    <div class="col-md-6">
      <form method="post" class="card card-body bg-secondary">
        <input type="hidden" name="id" value="<?=htmlspecialchars($edit['id'] ?? '')?>">
        <div class="mb-2"><label class="form-label">Titre</label><input class="form-control" name="title" value="<?=htmlspecialchars($edit['title'] ?? '')?>" required></div>
        <div class="mb-2"><label class="form-label">Sous‑titre</label><input class="form-control" name="subtitle" value="<?=htmlspecialchars($edit['subtitle'] ?? '')?>"></div>
        <div class="mb-2"><label class="form-label">Collection</label><input class="form-control" name="series" value="<?=htmlspecialchars($edit['series'] ?? '')?>"></div>
        <div class="mb-2"><label class="form-label">Langues (comma)</label><input class="form-control" name="languages" value="<?=htmlspecialchars(isset($edit['languages'])?implode(',', json_decode($edit['languages'],true)??[]):'fr')?>"></div>
        <div class="mb-2"><label class="form-label">Description</label><textarea class="form-control" name="description" rows="4"><?=htmlspecialchars($edit['description'] ?? '')?></textarea></div>
        <div class="mb-2"><label class="form-label">Note</label><input type="number" step="0.1" class="form-control" name="rating" value="<?=htmlspecialchars($edit['rating'] ?? '')?>"></div>
        <div class="mb-2"><label class="form-label">Cover URL</label><input class="form-control" name="cover_url" value="<?=htmlspecialchars($edit['cover_url'] ?? '')?>"></div>
        <div class="mb-2"><label class="form-label">Lien physique (Amazon KDP)</label><input class="form-control" name="physical_link" value="<?=htmlspecialchars($edit['physical_link'] ?? '')?>"></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="availability_ebook" <?=!empty($edit['availability_ebook'])?'checked':''?>> <label class="form-check-label">Ebook</label></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="availability_audiobook" <?=!empty($edit['availability_audiobook'])?'checked':''?>> <label class="form-check-label">Audiobook</label></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="availability_music" <?=!empty($edit['availability_music'])?'checked':''?>> <label class="form-check-label">Ambiances musicales</label></div>
        <div class="mt-3 d-flex gap-2">
          <button class="btn btn-warning">Enregistrer</button>
          <?php if($edit){ ?><button name="delete" value="1" class="btn btn-danger" onclick="return confirm('Supprimer ?')">Supprimer</button><?php } ?>
        </div>
      </form>
    </div>
    <div class="col-md-6">
      <div class="list-group">
        <?php foreach($items as $b): ?>
          <a href="?id=<?=$b['id']?>" class="list-group-item list-group-item-action bg-secondary text-light mb-2">
            <div class="fw-semibold"><?=htmlspecialchars($b['title'])?></div>
            <div class="small opacity-75">ID <?=$b['id']?> • <?=htmlspecialchars($b['series'] ?? '')?></div>
          </a>
        <?php endforeach; ?>
      </div>
    </div>
  </div>
</div>
</body></html>