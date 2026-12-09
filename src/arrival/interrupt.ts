// "새 메시지" 화면이 끼어들지 않는 화면 목록. 시간이 지나면 스스로 화면을 바꾸는 연출 화면은 위에 올라온 도착 화면을 지워 버리므로 여기에 둔다.
/** 이미 알리는 중(arrival), 전송 연출(sending, 끝나면 처음 화면으로), 일기 저장 연출(diarySaved, 끝나면 목록으로 바꿈), 한 줄 알림(done, 끝나면 이전 화면으로) */
export const DONT_INTERRUPT = new Set(['arrival', 'sending', 'diarySaved', 'done']);
