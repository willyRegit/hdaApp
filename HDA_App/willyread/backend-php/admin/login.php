<?php session_start(); require_once __DIR__.'/../config.php'; cors();
if ($_SERVER['REQUEST_METHOD']==='POST'){
  $email=trim($_POST['email']??''); $pass=$_POST['password']??'';
  $stmt=pdo()->prepare('SELECT * FROM users WHERE email=?'); $stmt->execute([$email]); $u=$stmt->fetch();
  if($u && password_verify($pass,$u['password_hash']??'')){
    $_SESSION['uid']=$u['id']; $_SESSION['role']=$u['role']; header('Location: index.php'); exit;
  }
  $err='Identifiants invalides';
}
?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin Willyread – Connexion</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head><body class="bg-dark text-light">
<div class="container py-5">
  <div class="row justify-content-center"><div class="col-md-4">
    <h1 class="h4 mb-3">Admin Willyread</h1>
    <?php if(!empty($err)) echo '<div class="alert alert-danger">'.$err.'</div>'; ?>
    <form method="post" class="card card-body bg-secondary">
      <div class="mb-2"><label class="form-label">Email</label><input name="email" type="email" class="form-control" required></div>
      <div class="mb-2"><label class="form-label">Mot de passe</label><input name="password" type="password" class="form-control" required></div>
      <button class="btn btn-warning w-100">Se connecter</button>
    </form>
  </div></div>
</div>
</body></html>