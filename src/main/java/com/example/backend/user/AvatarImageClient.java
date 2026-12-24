package com.example.backend.user;

/**
 * AI 头像图片生成客户端。业务层只依赖这个接口，测试时可以替换成假实现。
 */
public interface AvatarImageClient {

    /**
     * 根据提示词生成一张 1:1 头像图片，返回图片字节。
     */
    byte[] generate(String prompt);
}
