package com.example.backend.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.task.TaskService;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;
import com.example.backend.user.dto.UserResponse;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private TaskService taskService;

    @InjectMocks
    private AdminService adminService;

    @Test
    void updateRoleShouldRejectChangingOwnAdminRole() {
        assertThatThrownBy(() -> adminService.updateRole(1L, 1L, UserRole.USER))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.BAD_REQUEST);
                    assertThat(ex.getMessage()).isEqualTo("不能取消自己的管理员角色");
                });

        verify(userRepository, never()).findById(any());
    }

    @Test
    void updateRoleShouldRejectUnknownUser() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> adminService.updateRole(1L, 99L, UserRole.ADMIN))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.NOT_FOUND);
                    assertThat(ex.getMessage()).isEqualTo("用户不存在");
                });
    }

    @Test
    void updateRoleShouldSaveNewRole() {
        User user = new User();
        user.setId(5L);
        user.setUsername("bob");
        user.setEmail("bob@example.com");
        user.setRole(UserRole.USER);
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(userRepository.saveAndFlush(user)).thenReturn(user);

        UserResponse response = adminService.updateRole(1L, 5L, UserRole.ADMIN);

        assertThat(response.getRole()).isEqualTo(UserRole.ADMIN);
        verify(userRepository).saveAndFlush(user);
    }

    @Test
    void listUsersShouldRejectInvalidPagination() {
        assertThatThrownBy(() -> adminService.listUsers(-1, 10, null))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR);
                    assertThat(ex.getMessage()).isEqualTo("page 不能小于 0");
                });
        assertThatThrownBy(() -> adminService.listUsers(0, 101, null))
                .isInstanceOfSatisfying(BusinessException.class, ex -> {
                    assertThat(ex.getErrorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR);
                    assertThat(ex.getMessage()).isEqualTo("size 需在 1-100 之间");
                });

        verify(userRepository, never()).findAll(any(org.springframework.data.domain.Pageable.class));
    }
}
