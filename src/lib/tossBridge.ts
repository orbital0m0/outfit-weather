// 토스 앱 안에서만 쓰는 기능(뒤로가기, 화면 닫기).
// 앱인토스 번들(mode toss-ait)에서만 SDK를 불러오고, 웹 미리보기·개인용에서는 아무것도 하지 않는다.
export const IN_TOSS_APP = import.meta.env.MODE === 'toss-ait';

type Unsub = () => void;

// 시스템 뒤로가기를 가로챈다. handler가 true를 돌려주면 앱이 처리한 것이고, false면 미니앱을 닫는다.
export function onTossBack(handler: () => boolean): Unsub {
  if (!IN_TOSS_APP) return () => {};
  let unsub: Unsub = () => {};
  let cancelled = false;
  import('@apps-in-toss/web-framework')
    .then(({ graniteEvent, Screen }) => {
      if (cancelled) return;
      unsub = graniteEvent.addEventListener('backEvent', {
        onEvent: () => {
          if (!handler()) Screen.close().catch(() => {});
        },
        onError: () => {},
      });
    })
    .catch(() => {});
  return () => {
    cancelled = true;
    unsub();
  };
}
