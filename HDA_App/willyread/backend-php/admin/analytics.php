<?php session_start(); require_once __DIR__.'/../config.php'; if(($_SESSION['uid']??0)<=0) { header('Location: login.php'); exit; }
$pdo=pdo();
$from = $_GET['from'] ?? date('Y-m-d', strtotime('-7 days'));
$to   = $_GET['to']   ?? date('Y-m-d');

// daily
$st=$pdo->prepare("SELECT DATE(created_at) d, COUNT(*) c FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY d ORDER BY d");
$st->execute([$from,$to]); $daily=$st->fetchAll();
// hourly
$st=$pdo->prepare("SELECT HOUR(created_at) h, COUNT(*) c FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY h ORDER BY h");
$st->execute([$from,$to]); $hourly=$st->fetchAll();
// top pages
$st=$pdo->prepare("SELECT path, COUNT(*) c FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY path ORDER BY c DESC LIMIT 20");
$st->execute([$from,$to]); $top=$st->fetchAll();
// totals
$st=$pdo->prepare("SELECT COUNT(DISTINCT sid) s FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ?"); $st->execute([$from,$to]); $sessions=$st->fetch()['s']??0;
$st=$pdo->prepare("SELECT COUNT(*) p FROM analytics_pageviews WHERE DATE(created_at) BETWEEN ? AND ?"); $st->execute([$from,$to]); $pageviews=$st->fetch()['p']??0;
// recent
$recent=$pdo->query("SELECT sid, path, referrer, lang, created_at FROM analytics_pageviews ORDER BY id DESC LIMIT 50")->fetchAll();
?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Analytics – Admin Willyread</title>
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
</head><body class="bg-dark text-light">
<div class="container py-4">
  <div class="d-flex justify-content-between align-items-center mb-3">
    <h1 class="h4 m-0">Analytics</h1>
    <div><a class="btn btn-secondary" href="index.php">Retour</a></div>
  </div>
  <form class="row g-2 mb-3" method="get">
    <div class="col-auto"><label class="form-label">Du</label><input type="date" name="from" value="<?=htmlspecialchars($from)?>" class="form-control"></div>
    <div class="col-auto"><label class="form-label">Au</label><input type="date" name="to" value="<?=htmlspecialchars($to)?>" class="form-control"></div>
    <div class="col-auto align-self-end"><button class="btn btn-warning">Appliquer</button></div>
  </form>

  <div class="row g-3 mb-4">
    <div class="col-md-3"><div class="card card-body bg-secondary"><div class="small opacity-75">Sessions</div><div class="fs-4 fw-bold"><?=$sessions?></div></div></div>
    <div class="col-md-3"><div class="card card-body bg-secondary"><div class="small opacity-75">Pages vues</div><div class="fs-4 fw-bold"><?=$pageviews?></div></div></div>
    <div class="col-md-6"><div class="card card-body bg-secondary"><canvas id="chartDaily" height="70"></canvas></div></div>
  </div>

  <div class="row g-3">
    <div class="col-md-6"><div class="card card-body bg-secondary"><h6>Heures (agrégées)</h6><canvas id="chartHourly" height="120"></canvas></div></div>
    <div class="col-md-6"><div class="card card-body bg-secondary"><h6>Pages les plus visitées</h6>
      <table class="table table-sm table-dark table-striped"><thead><tr><th>Page</th><th>Vues</th></tr></thead><tbody>
      <?php foreach($top as $t){ echo '<tr><td>'.htmlspecialchars($t['path']).'</td><td>'.$t['c'].'</td></tr>'; } ?>
      </tbody></table>
    </div></div>
  </div>

  <div class="card card-body bg-secondary mt-3">
    <h6>Dernières visites</h6>
    <table class="table table-sm table-dark table-striped"><thead><tr><th>Heure</th><th>Session</th><th>Page</th><th>Referrer</th><th>Lang</th></tr></thead><tbody>
      <?php foreach($recent as $r){ echo '<tr><td>'.$r['created_at'].'</td><td class="text-truncate" style="max-width:140px">'.htmlspecialchars($r['sid']).'</td><td>'.htmlspecialchars($r['path']).'</td><td class="text-truncate" style="max-width:240px">'.htmlspecialchars($r['referrer']??'').'</td><td>'.htmlspecialchars($r['lang']??'').'</td></tr>'; } ?>
    </tbody></table>
  </div>
</div>
<script>
const dailyLabels = <?=json_encode(array_column($daily,'d'))?>;
const dailyData   = <?=json_encode(array_map('intval', array_column($daily,'c')))?>;
new Chart(document.getElementById('chartDaily'),{type:'line',data:{labels:dailyLabels,datasets:[{label:'Pages vues',data:dailyData,borderColor:'#f5c249',backgroundColor:'rgba(245,194,73,0.2)'}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
const hours = Array.from({length:24},(_,i)=>i);
const map = new Map(<?=json_encode($hourly)?>.map(o=>[parseInt(o.h),parseInt(o.c)]));
const hourData = hours.map(h=> (map.get(h)||0));
new Chart(document.getElementById('chartHourly'),{type:'bar',data:{labels:hours.map(h=>('0'+h).slice(-2)+':00'),datasets:[{label:'Vues',data:hourData,backgroundColor:'#6c757d'}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
</script>
</body></html>