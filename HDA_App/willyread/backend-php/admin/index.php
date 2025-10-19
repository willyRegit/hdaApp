<?php session_start(); require_once __DIR__.'/../config.php'; if(($_SESSION['uid']??0)<=0) { header('Location: login.php'); exit; } ?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin Willyread</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head><body class="bg-dark text-light">
<div class="container py-4">
  <div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h4 m-0">Tableau de bord</h1>
    <a class="btn btn-outline-light" href="logout.php">Déconnexion</a>
  </div>
  <div class="row g-3">
    <div class="col-md-4"><a href="books.php" class="btn btn-warning w-100">Gérer les livres</a></div>
    <div class="col-md-4"><a href="attachments.php" class="btn btn-secondary w-100">Gérer les médias (images/vidéos/audios)</a></div>
    <div class="col-md-4"><a href="analytics.php" class="btn btn-outline-light w-100">Voir les statistiques</a></div>
  </div>
</div>
</body></html>