// Theo dõi phiên phía trình duyệt để phản hồi cũ không sửa dữ liệu phiên mới.
let revision = 0

export const getAuthSessionRevision = () => revision

export const advanceAuthSession = () => ++revision
