// このページの「試す」で使う処理
document.addEventListener('DOMContentLoaded', function () {
    var log = document.getElementById('js-log');
    function write(s) { log.textContent = s; }

    document.getElementById('js-demo').addEventListener('click', function () {
        TourDock.start({
            key: 'docs-shift-v1',
            steps: [
                { title: 'ようこそ', text: '1分で使い方を説明します。\n矢印キーでも進めます。' },
                { target: '#js-target', title: 'シフトを追加', text: 'ここから1日ずつ追加します。', side: 'right' },
                { target: '#js-month', title: '月を切り替える', text: '来月の分も先に入れられます。' }
            ],
            onEnd: function (reason, index) {
                write('onEnd: ' + (reason === 'done' ? '最後まで見た（done）' : '途中で閉じた（skip）') + ' / ' + (index + 1) + '番目で終了');
            }
        });
    });
});
